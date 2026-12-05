'use strict';

const highSchoolSubjects = [
  'Português', 'Literatura', 'Educação Física', 'Produção Textual', 'Matemática 1',
  'Matemática 2', 'Física', 'Química', 'Biologia', 'História', 'Geografia',
  'Filosofia', 'Sociologia', 'Inglês', 'Espanhol',
];

const grades = {
  '9': {
    label: '9º ano EF',
    subjects: ['Português', 'Produção Textual', 'Matemática', 'Ciências', 'História', 'Geografia', 'Inglês', 'Arte', 'Educação Física'],
  },
  '1': { label: '1º ano EM', subjects: highSchoolSubjects },
  '2': { label: '2º ano EM', subjects: highSchoolSubjects },
  '3': {
    label: '3º ano EM',
    subjects: highSchoolSubjects.flatMap(name => name === 'Química' ? ['Química 1', 'Química 2'] : [name]),
  },
};
const gradeIds = Object.keys(grades);
const defaultCriteria = { passing: 6, weights: [1, 2, 3, 4], factors: [0.5, 0.5, 0.5, 1] };
const attentionTarget = 7;
const previousBimesters = ['b1', 'b2', 'b3'];
const components = ['sim', 'ph', 'concept'];
// Retain the fourth-bimester field for compatibility with older backups.
const noteKeys = [...previousBimesters, 'b4', ...components, 'exam'];
const storageKey = 'cec-notas-v1';
const get = id => document.getElementById(id);
const locale = 'pt-BR';
const normalize = text => text.trim().normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase(locale);
const displayNumber = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const displayExact = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 6 });
const displayCriterion = new Intl.NumberFormat(locale, { maximumFractionDigits: 20, useGrouping: false });
const clean = number => Math.round(number * 1e9) / 1e9;
const roundedTarget = number => Math.ceil(clean(number * 10)) / 10;

function blank() {
  return {
    student: '',
    classroom: '',
    grade: '2',
    lists: Object.fromEntries(gradeIds.map(grade => [grade, []])),
    initialized: {},
    curriculum3: true,
    starterLists: true,
  };
}

function newSubject(name) {
  return {
    id: globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2),
    name,
    criteria: null,
    notes: Object.fromEntries(noteKeys.map(key => [key, ''])),
  };
}

function parseNumber(text, max = Infinity, limit = 4) {
  if (!text.trim()) return null;
  const normalized = text.trim().replace(',', '.');
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized)) return NaN;
  if ((normalized.split('.')[1]?.length ?? 0) > limit) return NaN;
  const number = Number(normalized);
  return Number.isFinite(number) && number <= max ? number : NaN;
}

function validCriteria(criteria) {
  return criteria
    && Number.isFinite(criteria.passing) && criteria.passing >= 0 && criteria.passing <= 10
    && Array.isArray(criteria.weights) && criteria.weights.length === 4
    && criteria.weights.every(weight => Number.isFinite(weight) && weight >= 0.0001 && weight <= 100)
    && Array.isArray(criteria.factors) && criteria.factors.length === 4
    && criteria.factors.every((factor, index) => Number.isFinite(factor) && factor >= (index === 3 ? 0.0001 : 0) && factor <= 100);
}

function sanitize(data) {
  if (!data || !data.lists || typeof data.lists !== 'object' || !gradeIds.includes(data.grade)) {
    throw new Error('Formato de backup inválido.');
  }

  const next = blank();
  next.student = typeof data.student === 'string' ? data.student.slice(0, 100) : '';
  next.classroom = typeof data.classroom === 'string' ? data.classroom.slice(0, 30) : '';
  next.grade = data.grade;

  for (const grade of gradeIds) {
    const source = data.lists[grade] ?? [];
    if (!Array.isArray(source) || source.length > 200) throw new Error('Lista de disciplinas inválida.');
    const seen = new Set();

    for (const item of source) {
      if (!item || typeof item.name !== 'string' || !item.name.trim()
          || !item.notes || typeof item.notes !== 'object') {
        throw new Error('Disciplina inválida.');
      }
      const name = item.name.trim().slice(0, 80);
      // Match the old duplicate check so imports retain distinct legacy subjects.
      const legacyName = name.toLocaleLowerCase(locale);
      if (seen.has(legacyName)) continue;
      seen.add(legacyName);

      const subject = newSubject(name);
      if (typeof item.id === 'string' && /^[a-z\d-]{1,80}$/i.test(item.id)
          && !next.lists[grade].some(existing => existing.id === item.id)) {
        subject.id = item.id;
      }
      if (validCriteria(item.criteria)) {
        const { passing, weights, factors } = item.criteria;
        subject.criteria = { passing, weights: [...weights], factors: [...factors] };
      }
      for (const key of noteKeys) {
        const value = item.notes[key];
        subject.notes[key] = typeof value === 'string' ? value.slice(0, 24) : '';
      }
      next.lists[grade].push(subject);
    }

    // Keep a legacy Química entry's notes if a backup predates the split.
    if (grade === '3' && data.curriculum3 !== true && source.length > 0) {
      const list = next.lists[grade];
      const chemistry = list.find(subject => normalize(subject.name) === 'quimica');
      if (chemistry && !list.some(subject => normalize(subject.name) === 'quimica 1')) {
        chemistry.name = 'Química 1';
      }
      for (const name of ['Química 1', 'Química 2']) {
        if (list.length < 200 && !list.some(subject => normalize(subject.name) === normalize(name))) {
          list.push(newSubject(name));
        }
      }
    }

    // Give older empty lists their new starter set on first visit, once only.
    const oldEmptyList = source.length === 0
      && ((grade === '3' && data.curriculum3 !== true)
        || ((grade === '1' || grade === '9') && data.starterLists !== true));
    if (!oldEmptyList && (data.initialized?.[grade] === true || source.length > 0)) {
      next.initialized[grade] = true;
    }
  }
  return next;
}

function readState() {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? sanitize(JSON.parse(saved)) : blank();
  } catch {
    get('saveStatus').textContent = 'Não foi possível carregar os dados locais.';
    return blank();
  }
}

let state = readState();
let editing = null;
const subjects = () => state.lists[state.grade];
const criteriaFor = subject => subject.criteria || defaultCriteria;

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    get('saveStatus').textContent = 'Salvo neste navegador';
  } catch {
    get('saveStatus').textContent = 'Não foi possível salvar. Exporte um backup.';
  }
}

function hasSubject(name, exceptId) {
  const lowerName = name.toLocaleLowerCase(locale);
  return subjects().some(subject => subject.id !== exceptId && subject.name.toLocaleLowerCase(locale) === lowerName);
}

function addStarterSubjects() {
  for (const name of grades[state.grade].subjects) {
    if (subjects().length < 200 && !hasSubject(name)) subjects().push(newSubject(name));
  }
}

function initializeGrade() {
  if (state.initialized[state.grade]) return;
  addStarterSubjects();
  state.initialized[state.grade] = true;
}

function calculate(notes, rule) {
  const values = Object.fromEntries(noteKeys.map(key => [key, parseNumber(notes[key], key.startsWith('b') ? 10 : Infinity)]));
  const hasBase = previousBimesters.every(key => Number.isFinite(values[key]));
  const weightTotal = rule.weights.reduce((sum, weight) => sum + weight, 0);
  const weighted = hasBase
    ? previousBimesters.reduce((sum, key, index) => sum + values[key] * rule.weights[index], 0)
    : null;
  const rawTarget = hasBase ? clean((rule.passing * weightTotal - weighted) / rule.weights[3]) : null;
  const target = hasBase ? Math.max(0, rawTarget) : null;
  const activeComponents = components.filter((key, index) => rule.factors[index] > 0);
  const hasComponents = activeComponents.every(key => Number.isFinite(values[key]));
  const subtotal = hasComponents
    ? clean(rule.factors.slice(0, 3).reduce((sum, factor, index) => factor ? sum + values[components[index]] * factor : sum, 0))
    : null;
  const proof = hasBase && (hasComponents || rawTarget <= 0)
    ? Math.max(0, clean((rawTarget - (subtotal ?? 0)) / rule.factors[3]))
    : null;
  const simulated = hasComponents && Number.isFinite(values.exam)
    ? clean(subtotal + values.exam * rule.factors[3])
    : null;
  const average = hasBase && simulated !== null && simulated <= 10
    ? clean((weighted + simulated * rule.weights[3]) / weightTotal)
    : null;

  return { values, target, proof, simulated, average };
}

function classify(calculation, rule) {
  const { target, average } = calculation;
  if (target === null) return { kind: 'pending', label: 'Aguardando notas' };
  if (target > 10) {
    return { kind: 'critical', label: 'Situação crítica', reason: 'Meta acima de 10,0' };
  }
  if (average !== null && average < rule.passing) {
    return { kind: 'warn', label: 'Em atenção', reason: 'Simulação abaixo da média' };
  }
  if (roundedTarget(target) >= attentionTarget) {
    return { kind: 'warn', label: 'Em atenção', reason: 'Meta alta no 4º bimestre' };
  }
  return { kind: 'good', label: 'Meta baixa' };
}

function updateHero() {
  const firstName = state.student.trim().split(/\s+/)[0];
  get('heroTitle').textContent = firstName ? 'Olá, ' + firstName + '!' : 'Olá, estudante!';
  get('heroGrade').textContent = grades[state.grade].label;
}

function syncProfile() {
  updateHero();
  get('student').value = state.student;
  get('classroom').value = state.classroom;
  get('grade').value = state.grade;
  get('subjectsGrade').textContent = grades[state.grade].label;
  get('subjectsNotice').hidden = state.grade === '2';
  get('gradeNotice').textContent = state.grade === '2'
    ? 'Padrão do 2º ano com média 6,0 e pesos 1, 2, 3 e 4. Os critérios podem ser editados em cada disciplina.'
    : 'Esta série usa provisoriamente o padrão do 2º ano. Confira a lista de disciplinas e ajuste os critérios conforme sua turma.';
  get('example').hidden = state.grade !== '2';
}

const pageHeadings = { home: 'heroTitle', subjects: 'subjectsTitle', profile: 'profileTitle', data: 'dataTitle' };

function go(page, focus = true) {
  for (const section of document.querySelectorAll('.page')) section.hidden = section.id !== 'page-' + page;
  for (const button of document.querySelectorAll('.nav [data-go]')) {
    if (button.dataset.go === page) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  if (focus) {
    window.scrollTo(0, 0);
    get(pageHeadings[page]).focus({ preventScroll: true });
  }
}

function openSubject(id) {
  go('subjects', false);
  get('subjectSearch').value = '';
  filterSubjects();
  const card = document.getElementById('subject-' + id);
  if (!card) return;
  card.open = true;
  card.querySelector('summary').focus({ preventScroll: true });
  card.scrollIntoView({ block: 'start' });
}

function renderDashboard() {
  const outcomes = subjects().map(subject => {
    const rule = criteriaFor(subject);
    const calculation = calculate(subject.notes, rule);
    return { subject, target: calculation.target, ...classify(calculation, rule) };
  });

  get('count').textContent = outcomes.length;
  get('low').textContent = outcomes.filter(outcome => outcome.kind === 'good').length;
  get('attention').textContent = outcomes.filter(outcome => outcome.kind === 'warn').length;
  get('critical').textContent = outcomes.filter(outcome => outcome.kind === 'critical').length;
  const pending = outcomes.filter(outcome => outcome.kind === 'pending').length;
  get('pending').textContent = pending === 1 ? '1 disciplina aguardando notas' : pending ? pending + ' disciplinas aguardando notas' : '';

  const priorityList = get('priorities');
  priorityList.replaceChildren();
  const priorities = outcomes.filter(outcome => outcome.kind === 'critical' || outcome.kind === 'warn');
  priorities.sort((a, b) => Number(b.kind === 'critical') - Number(a.kind === 'critical')
    || b.target - a.target || a.subject.name.localeCompare(b.subject.name, locale));

  if (!priorities.length) {
    const empty = document.createElement('p');
    empty.className = 'priority-empty';
    empty.textContent = pending || !outcomes.length
      ? 'Preencha as notas dos três primeiros bimestres para ver suas prioridades.'
      : 'Nenhuma disciplina sinalizada pelos critérios atuais.';
    priorityList.append(empty);
    return;
  }

  for (const outcome of priorities) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'priority-row ' + outcome.kind;
    row.innerHTML = '<span class="priority-icon" aria-hidden="true">!</span><span class="priority-info"><strong></strong><small></small></span><span class="priority-meta"><strong></strong><small>Meta 4º BIM</small></span>';
    row.querySelector('.priority-info strong').textContent = outcome.subject.name;
    row.querySelector('.priority-info small').textContent = outcome.reason;
    row.querySelector('.priority-meta strong').textContent = displayNumber.format(roundedTarget(outcome.target));
    row.addEventListener('click', () => openSubject(outcome.subject.id));
    priorityList.append(row);
  }
}

function showResult(result, value, hint, tone) {
  result.querySelector('.value').textContent = value === null ? '—' : displayNumber.format(roundedTarget(value));
  result.querySelector('.hint').textContent = hint;
  result.className = 'result ' + (result.classList.contains('target') ? 'target' : 'proof') + ' ' + tone;
}

function updateCard(card, subject) {
  const rule = criteriaFor(subject);
  const calculation = calculate(subject.notes, rule);
  const { target, proof, simulated, average, values } = calculation;
  const classification = classify(calculation, rule);
  const status = card.querySelector('.subject-status');
  status.className = 'subject-status ' + classification.kind;
  status.textContent = classification.label;
  const summary = card.querySelector('.summary-target');
  summary.hidden = target === null;
  if (target !== null) summary.querySelector('strong').textContent = displayNumber.format(roundedTarget(target));

  let invalid = false;
  for (const input of card.querySelectorAll('[data-key]')) {
    const bad = !input.disabled && Number.isNaN(values[input.dataset.key]);
    input.setAttribute('aria-invalid', String(bad));
    invalid ||= bad;
  }
  card.querySelector('.invalid').textContent = invalid
    ? 'Confira as notas. Use números a partir de zero e mantenha os bimestres entre 0 e 10.'
    : '';

  let targetHint = 'Informe os três primeiros bimestres.';
  if (target === 0) targetHint = 'Meta ponderada alcançada com as notas informadas.';
  if (target > 0) targetHint = 'Meta exata ' + displayExact.format(target);
  if (target > 10) targetHint = 'Meta acima de 10,0 pela média direta.';
  showResult(card.querySelector('.target'), target, targetHint, classification.kind);

  let proofHint = target === null ? 'Calcule primeiro a meta do bimestre.' : 'Preencha os componentes usados nesta disciplina.';
  if (proof === 0) proofHint = 'Meta alcançada com as notas informadas.';
  if (proof > 0) proofHint = 'Meta exata ' + displayExact.format(proof);
  if (target > 10 && proof !== null) proofHint += '. A meta bimestral supera 10,0.';
  showResult(card.querySelector('.proof'), proof, proofHint, target > 10 ? 'critical' : proof === null ? '' : 'good');

  const projected = simulated === null ? '—' : displayExact.format(simulated);
  card.querySelector('.project-value').textContent = projected + ' / ' + (average === null ? '—' : displayExact.format(average));
  const simulationStatus = card.querySelector('.simulation-status');
  simulationStatus.className = 'simulation-status muted';
  simulationStatus.textContent = '';
  if (simulated > 10) {
    simulationStatus.textContent = 'O bimestre simulado supera 10,0. Revise os valores informados.';
    simulationStatus.classList.add('critical');
  } else if (average !== null) {
    const reached = average >= rule.passing;
    const threshold = displayExact.format(rule.passing);
    simulationStatus.textContent = reached ? 'Média ' + threshold + ' alcançada na simulação.' : 'Simulação abaixo da média ' + threshold + '.';
    simulationStatus.classList.add(reached ? 'good' : 'critical');
  }
}

function syncCard(card, subject) {
  const rule = criteriaFor(subject);
  card.querySelector('.name').textContent = subject.name;
  card.querySelector('.subject-icon').textContent = subject.name.slice(0, 2).toLocaleUpperCase(locale);
  card.querySelector('.criteria-mark').textContent = subject.criteria
    ? 'Critérios personalizados'
    : state.grade === '2' ? 'Critérios padrão' : 'Critérios provisórios';
  for (const label of card.querySelectorAll('[data-bim-label]')) {
    const index = Number(label.dataset.bimLabel);
    label.textContent = (index + 1) + 'º BIM · peso ' + displayCriterion.format(rule.weights[index]);
  }
  for (const input of card.querySelectorAll('[data-key]')) {
    const key = input.dataset.key;
    const componentIndex = components.indexOf(key);
    input.disabled = componentIndex !== -1 && rule.factors[componentIndex] === 0;
    input.value = subject.notes[key];
    const label = input.closest('label').querySelector('span').textContent;
    input.setAttribute('aria-label', subject.name + ' — ' + label);
    input.title = input.disabled ? 'Componente desconsiderado pelos critérios' : '';
  }
  updateCard(card, subject);
}

function filterSubjects() {
  const query = normalize(get('subjectSearch').value);
  let shown = 0;
  for (const card of get('subjects').children) {
    card.hidden = !normalize(card.querySelector('.name').textContent).includes(query);
    if (!card.hidden) shown++;
  }
  get('noSearch').hidden = !query || shown > 0 || !subjects().length;
  get('emptySubjects').hidden = subjects().length > 0;
}

function renderSubjects() {
  const root = get('subjects');
  const opened = new Set(Array.from(root.querySelectorAll('[open]'), card => card.id));
  root.replaceChildren();

  for (const subject of subjects()) {
    const card = get('subjectTemplate').content.firstElementChild.cloneNode(true);
    card.id = 'subject-' + subject.id;
    card.open = opened.has(card.id);
    syncCard(card, subject);

    for (const input of card.querySelectorAll('[data-key]')) {
      input.addEventListener('input', () => {
        subject.notes[input.dataset.key] = input.value.slice(0, 24);
        save();
        updateCard(card, subject);
        renderDashboard();
      });
    }
    card.querySelector('.edit').addEventListener('click', () => editSubject(card, subject));
    card.querySelector('.remove').addEventListener('click', () => {
      if (!window.confirm('Excluir ' + subject.name + ' e suas notas?')) return;
      state.lists[state.grade] = subjects().filter(item => item.id !== subject.id);
      save();
      render();
      get('newSubject').focus();
    });
    root.append(card);
  }
  filterSubjects();
}

function render() {
  initializeGrade();
  syncProfile();
  renderSubjects();
  renderDashboard();
}

function fillCriteria(criteria) {
  get('criteriaPassing').value = displayCriterion.format(criteria.passing);
  criteria.weights.forEach((weight, index) => get('criteriaWeight' + (index + 1)).value = displayCriterion.format(weight));
  criteria.factors.forEach((factor, index) => get('criteriaFactor' + index).value = displayCriterion.format(factor));
}

function editSubject(card, subject) {
  editing = { card, subject };
  get('criteriaName').value = subject.name;
  get('criteriaError').textContent = '';
  fillCriteria(criteriaFor(subject));
  get('criteriaDialog').showModal();
}

get('criteriaDialog').addEventListener('close', () => { editing = null; });
get('closeCriteria').addEventListener('click', () => get('criteriaDialog').close());
get('restoreCriteria').addEventListener('click', () => {
  fillCriteria(defaultCriteria);
  get('criteriaError').textContent = '';
});
get('criteriaForm').addEventListener('submit', event => {
  event.preventDefault();
  if (!editing) return;
  const { card, subject } = editing;
  const name = get('criteriaName').value.trim();
  const readCriterion = id => parseNumber(get(id).value, 100, 20);
  const criteria = {
    passing: readCriterion('criteriaPassing'),
    weights: [1, 2, 3, 4].map(index => readCriterion('criteriaWeight' + index)),
    factors: [0, 1, 2, 3].map(index => readCriterion('criteriaFactor' + index)),
  };
  if (!name || hasSubject(name, subject.id)) {
    get('criteriaError').textContent = 'Informe um nome diferente dos nomes já usados nesta série.';
    get('criteriaName').focus();
    return;
  }
  if (!validCriteria(criteria)) {
    get('criteriaError').textContent = 'Use média de 0 a 10, pesos e fator da prova de 0,0001 a 100 e os outros fatores de 0 a 100.';
    return;
  }
  subject.name = name;
  subject.criteria = JSON.stringify(criteria) === JSON.stringify(defaultCriteria) ? null : criteria;
  syncCard(card, subject);
  if (get('subjectSearch').value && !normalize(name).includes(normalize(get('subjectSearch').value))) {
    get('subjectSearch').value = '';
  }
  filterSubjects();
  renderDashboard();
  save();
  get('criteriaDialog').close();
});

get('student').addEventListener('input', event => {
  state.student = event.target.value;
  save();
  updateHero();
});
get('classroom').addEventListener('input', event => {
  state.classroom = event.target.value;
  save();
});
get('grade').addEventListener('change', event => {
  state.grade = event.target.value;
  get('subjectSearch').value = '';
  get('profileStatus').textContent = '';
  render();
  save();
});

get('addForm').addEventListener('submit', event => {
  event.preventDefault();
  const input = get('newSubject');
  const name = input.value.trim();
  if (!name || hasSubject(name)) {
    get('addError').textContent = 'Informe um nome que ainda não está na lista.';
    input.focus();
    return;
  }
  if (subjects().length >= 200) {
    get('addError').textContent = 'Esta série já atingiu o limite de 200 disciplinas.';
    return;
  }
  get('addError').textContent = '';
  const created = newSubject(name);
  subjects().push(created);
  input.value = '';
  save();
  render();
  openSubject(created.id);
});

get('preset').addEventListener('click', () => {
  const before = subjects().length;
  addStarterSubjects();
  const added = subjects().length - before;
  save();
  render();
  if (!added && subjects().length >= 200) {
    get('profileStatus').textContent = 'Esta série já atingiu o limite de 200 disciplinas.';
    return;
  }
  get('profileStatus').textContent = added === 1 ? 'Uma disciplina adicionada.'
    : added ? added + ' disciplinas adicionadas.' : 'As disciplinas da lista inicial já estão cadastradas.';
});

get('example').addEventListener('click', () => {
  if (state.grade !== '2') return;
  const name = 'Exemplo da planilha';
  let subject = subjects().find(item => item.name === name);
  if (!subject && subjects().length >= 200) {
    get('profileStatus').textContent = 'Esta série já atingiu o limite de 200 disciplinas.';
    return;
  }
  if (!subject) {
    subject = newSubject(name);
    Object.assign(subject.notes, { b1: '5,2', b2: '6,4', b3: '5,6', sim: '3', ph: '3,3', concept: '1' });
    subjects().unshift(subject);
    save();
    render();
  }
  openSubject(subject.id);
});

get('export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cec-backup.json';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
});
get('import').addEventListener('click', () => get('file').click());
get('file').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 2e6) throw new Error('O arquivo excede 2 MB.');
    const next = sanitize(JSON.parse(await file.text()));
    if (!window.confirm('Substituir seus dados atuais por este backup?')) return;
    state = next;
    get('subjectSearch').value = '';
    render();
    save();
    get('dataStatus').textContent = 'Backup importado.';
  } catch (error) {
    get('dataStatus').textContent = 'Não foi possível importar o backup. ' + error.message;
  } finally {
    event.target.value = '';
  }
});
get('reset').addEventListener('click', () => {
  if (!window.confirm('Apagar as notas e os dados de todas as séries? As disciplinas iniciais serão recriadas vazias.')) return;
  state = blank();
  get('subjectSearch').value = '';
  render();
  save();
  get('dataStatus').textContent = 'Dados apagados.';
});

let cardsBeforePrint = null;
window.addEventListener('beforeprint', () => {
  if (cardsBeforePrint) return;
  cardsBeforePrint = Array.from(get('subjects').children, card => ({ card, open: card.open, hidden: card.hidden }));
  for (const { card } of cardsBeforePrint) {
    card.open = true;
    card.hidden = false;
  }
});
window.addEventListener('afterprint', () => {
  if (!cardsBeforePrint) return;
  for (const { card, open, hidden } of cardsBeforePrint) {
    card.open = open;
    card.hidden = hidden;
  }
  cardsBeforePrint = null;
});
get('print').addEventListener('click', () => window.print());
get('subjectSearch').addEventListener('input', filterSubjects);
for (const button of document.querySelectorAll('[data-go]')) {
  button.addEventListener('click', () => go(button.dataset.go));
}
render();
