const $ = s => document.querySelector(s);
const esc = v => v == null || v === '' ? '—' : String(v).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
const falha = e => { $('#ok').hidden = true; const el = $('#erro'); el.textContent = e.message; el.hidden = false; };

async function get(url, opcoes) {
  let r;
  try { r = await fetch(url, opcoes); } catch { throw new Error('Servidor fora do ar. Execute a classe Main e recarregue a página.'); }
  const j = await r.json();
  if (!r.ok) throw new Error(j.erro);
  return j;
}

function tabela(rows, cols) {
  if (!rows.length) return '<p class="vazio">Nenhum registro encontrado.</p>';
  const cab = cols.map(c => `<th>${c[1]}</th>`).join('');
  const lin = rows.map(r => {
    const id = r.id_chamado ? ` data-id="${r.id_chamado}"` : '';
    const tds = cols.map(c => c[0] === 'status'
      ? `<td><span class="tag">${esc(r.status)}</span></td>` : `<td>${esc(r[c[0]])}</td>`).join('');
    return `<tr class="s-${slug(r.status || '')}"${id}>${tds}</tr>`;
  }).join('');
  return `<div class="tb"><table><thead><tr>${cab}</tr></thead><tbody>${lin}</tbody></table></div>`;
}

const post = (url, dados) => get(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams(dados)
});

const COLS = [['id_chamado','#'],['titulo','Título'],['status','Status'],['categoria','Categoria'],
  ['prioridade','Prioridade'],['solicitante','Solicitante'],['data_abertura','Aberto em']];
let todos = [], filtro = 'Todos';

function aba(n) {
  document.querySelectorAll('main > section').forEach(s => s.hidden = s.id !== n);
  document.querySelectorAll('#abas button').forEach(b => b.classList.toggle('on', b.dataset.aba === n));
  $('#erro').hidden = true;
  $('#ok').hidden = true;
}

function listar() {
  $('#t-chamados').innerHTML = tabela(filtro === 'Todos' ? todos : todos.filter(c => c.status === filtro), COLS);
  document.querySelectorAll('#filtros button').forEach(b => b.classList.toggle('on', b.dataset.f === filtro));
}

async function chamados() {
  const [l, r] = await Promise.all([get('/api/chamados'), get('/api/resumo')]);
  todos = l;
  $('#filtros').innerHTML = [['Todos', l.length], ...r.map(x => [x.status, x.total])]
    .map(([n, t]) => `<button data-f="${esc(n)}">${esc(n)} (${t})</button>`).join('');
  $('#sel').innerHTML = l.map(c => `<option value="${c.id_chamado}">${c.id_chamado}: ${esc(c.titulo)}</option>`).join('');
  listar();
  if (l.length) await historico(l[0].id_chamado);
}

async function historico(id) {
  const h = await get('/api/historico?id=' + id), c = h.chamado[0];
  if (!c) throw new Error('Chamado não encontrado.');
  const campos = [['Solicitante', c.solicitante], ['Atendente', c.atendente], ['Técnico', c.tecnico],
    ['Aberto em', c.data_abertura], ['Atendido em', c.data_atendimento], ['Encerrado em', c.data_encerramento],
    ['Tempo até o atendimento', c.tempo_ate_atendimento], ['Tempo de atendimento', c.tempo_de_atendimento],
    ['Tempo total', c.tempo_total]];
  $('#h-resumo').innerHTML = `<h2>${c.id_chamado}: ${esc(c.titulo)} <span class="tag s-${slug(c.status)}">${esc(c.status)}</span></h2><dl>` +
    campos.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('') + '</dl>';
  $('#h-lista').innerHTML = h.interacoes.length
    ? h.interacoes.map(i => `<li class="t-${slug(i.tipo)}"><b>${esc(i.tipo)}</b> <time>${esc(i.data_hora)}</time> por ${esc(i.tecnico)}<p>${esc(i.descricao)}</p></li>`).join('')
    : '<li class="vazio">Este chamado ainda não tem interações.</li>';
  $('#sel').value = id;
}

async function mes() {
  const [a, m] = $('#mes-in').value.split('-');
  if (!a) { $('#t-mes').innerHTML = '<p class="vazio">Escolha um mês.</p>'; return; }
  $('#t-mes').innerHTML = tabela(await get(`/api/chamados-mes?ano=${a}&mes=${m}`), COLS);
}

async function pessoas() {
  const [s, a, t] = await Promise.all(['solicitantes', 'atendentes', 'tecnicos'].map(x => get('/api/' + x)));
  const base = [['nome', 'Nome'], ['email', 'E-mail'], ['telefone', 'Telefone']];
  $('#t-sol').innerHTML = tabela(s, [...base, ['departamento', 'Departamento']]);
  $('#t-ate').innerHTML = tabela(a, [...base, ['turno', 'Turno']]);
  $('#t-tec').innerHTML = tabela(t, [...base, ['especialidade', 'Especialidade']]);
}

const opcoes = rows => '<option value="">Selecione…</option>' +
  rows.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');

async function formulario() {
  const [s, a, c, p] = await Promise.all(['solicitantes', 'atendentes', 'categorias', 'prioridades'].map(x => get('/api/' + x)));
  $('#f-sol').innerHTML = opcoes(s.map(x => [x.id_pessoa, x.nome]));
  $('#f-ate').innerHTML = opcoes(a.map(x => [x.id_pessoa, x.nome]));
  $('#f-cat').innerHTML = opcoes(c.map(x => [x.id_categoria, x.nome]));
  $('#f-pri').innerHTML = opcoes(p.map(x => [x.id_prioridade, x.nome]));
}

$('#form-chamado').onsubmit = async e => {
  e.preventDefault();
  const f = e.target, bt = $('#f-bt');
  bt.disabled = true;
  try {
    const n = await post('/api/chamados', {
      titulo: f.titulo.value, descricao: f.descricao.value,
      id_solicitante: f.id_solicitante.value, id_atendente: f.id_atendente.value,
      id_categoria: f.id_categoria.value, id_prioridade: f.id_prioridade.value
    });
    f.reset();
    await chamados();
    await mes();
    aba('historico');
    await historico(n.id_chamado);
    $('#ok').textContent = `Chamado ${n.id_chamado} aberto com sucesso.`;
    $('#ok').hidden = false;
  } catch (err) { falha(err); } finally { bt.disabled = false; }
};

$('#abas').onclick = e => { if (e.target.dataset.aba) aba(e.target.dataset.aba); };
$('#filtros').onclick = e => { if (e.target.dataset.f) { filtro = e.target.dataset.f; listar(); } };
$('#t-chamados').onclick = $('#t-mes').onclick = e => {
  const tr = e.target.closest('tr[data-id]');
  if (tr) { aba('historico'); historico(tr.dataset.id).catch(falha); }
};
$('#sel').onchange = e => historico(e.target.value).catch(falha);
$('#mes-bt').onclick = () => mes().catch(falha);
$('#mes-in').value = new Date().toISOString().slice(0, 7);

chamados().then(mes).then(pessoas).then(formulario).catch(falha);
