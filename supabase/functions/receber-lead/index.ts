// =========================================================
// Edge Function: receber-lead
// Recebe o formulário "Sob medida" do site e grava em public.leads_site
// no projeto Supabase do sistema Pulsar principal.
//
// Deploy:  supabase functions deploy receber-lead --no-verify-jwt
// Secrets: supabase secrets set SITE_ORIGINS="https://pulsarprocessos.com.br,https://www.pulsarprocessos.com.br"
//          (SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem nas funções)
// =========================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ORIGENS = (Deno.env.get('SITE_ORIGINS') ?? '').split(',').map((o) => o.trim()).filter(Boolean);
const LIMITE_POR_IP = 5;          // envios
const JANELA_MINUTOS = 60;        // por hora

function cors(origin: string | null) {
  const permitido = origin && ORIGENS.includes(origin) ? origin : ORIGENS[0] ?? '';
  return {
    'Access-Control-Allow-Origin': permitido,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, apikey, authorization',
    'Vary': 'Origin',
  };
}

async function hash(texto: string) {
  const dados = new TextEncoder().encode(texto);
  const digest = await crypto.subtle.digest('SHA-256', dados);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

const limpa = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  const headers = { ...cors(origin), 'Content-Type': 'application/json' };

  if (req.method === 'OPTIONS') return new Response(null, { headers });
  if (req.method !== 'POST') return new Response(JSON.stringify({ erro: 'método' }), { status: 405, headers });
  if (ORIGENS.length && (!origin || !ORIGENS.includes(origin))) {
    return new Response(JSON.stringify({ erro: 'origem' }), { status: 403, headers });
  }

  let corpo: Record<string, unknown>;
  try { corpo = await req.json(); } catch { return new Response(JSON.stringify({ erro: 'json' }), { status: 400, headers }); }

  // Honeypot: robô preencheu o campo escondido → responde ok e descarta.
  if (limpa(corpo.site_url, 200)) return new Response(JSON.stringify({ ok: true }), { headers });

  const lead = {
    nome: limpa(corpo.nome, 120),
    empresa: limpa(corpo.empresa, 160),
    telefone: limpa(corpo.telefone, 30),
    email: limpa(corpo.email, 160).toLowerCase(),
    mensagem: limpa(corpo.mensagem, 2000),
    origem: limpa(corpo.origem, 40) || 'site-pulsar',
    pagina: limpa(corpo.pagina, 200),
  };
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email);
  if (lead.nome.length < 2 || lead.empresa.length < 2 || lead.telefone.replace(/\D/g, '').length < 10 || !emailOk || lead.mensagem.length < 3) {
    return new Response(JSON.stringify({ erro: 'dados' }), { status: 422, headers });
  }

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'desconhecido';
  const ip_hash = await hash(ip + (Deno.env.get('SUPABASE_URL') ?? ''));

  // Limite simples de envios por IP.
  const desde = new Date(Date.now() - JANELA_MINUTOS * 60_000).toISOString();
  const { count } = await supabase.from('leads_site').select('id', { count: 'exact', head: true })
    .eq('ip_hash', ip_hash).gte('criado_em', desde);
  if ((count ?? 0) >= LIMITE_POR_IP) {
    return new Response(JSON.stringify({ erro: 'limite' }), { status: 429, headers });
  }

  const { error } = await supabase.from('leads_site').insert({ ...lead, ip_hash });
  if (error) {
    console.error('insert leads_site', error.message);
    return new Response(JSON.stringify({ erro: 'gravar' }), { status: 500, headers });
  }

  // Ponto de extensão: avisar o Alan (e-mail / push / WhatsApp) — ver CLAUDE.md.
  return new Response(JSON.stringify({ ok: true }), { status: 201, headers });
});
