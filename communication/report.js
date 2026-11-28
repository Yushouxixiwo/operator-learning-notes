const search = document.querySelector('#query');
const status = document.querySelector('#search-status');
const results = document.querySelector('#search-results');
const normalize = value => value.normalize('NFKC').toLowerCase();
let searchIndex;
function loadSearchIndex() {
  if (!searchIndex) {
    searchIndex = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'search-index.js';
      script.onload = () => {
        const index = globalThis.reportSearchIndex;
        if (!Array.isArray(index)) {
          reject(new Error('搜索索引格式有误'));
          return;
        }
        resolve(index.map(([href, label, chapterTitle, text]) => ({
          href, label, chapterTitle, key: normalize(label + ' ' + text)
        })));
        delete globalThis.reportSearchIndex;
      };
      script.onerror = () => reject(new Error('无法读取搜索索引'));
      document.head.append(script);
    }).catch(error => {
      searchIndex = undefined;
      throw error;
    });
  }
  return searchIndex;
}

search.addEventListener('input', async () => {
  const query = search.value;
  const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
  results.replaceChildren();
  if (!terms.length) {
    status.textContent = '';
    return;
  }
  status.textContent = '正在搜索…';
  let records;
  try {
    records = await loadSearchIndex();
  } catch (error) {
    if (search.value === query) status.textContent = error.message;
    return;
  }
  if (search.value !== query) return;
  results.replaceChildren();
  const matching = records.filter(record => terms.every(term => record.key.includes(term)));
  matching.sort((a, b) => {
    const score = record => terms.filter(term => normalize(record.label).includes(term)).length;
    return score(b) - score(a);
  });
  status.textContent = matching.length
    ? '匹配 ' + matching.length + ' 处' + (matching.length > 12 ? '，显示前 12 处' : '')
    : '无匹配结果';
  for (const record of matching.slice(0, 12)) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = record.href;
    link.textContent = record.label;
    if (record.label !== record.chapterTitle) {
      const text = document.createElement('small');
      text.textContent = record.chapterTitle;
      link.append(text);
    }
    li.append(link);
    results.append(li);
  }
});
search.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    search.value = '';
    search.dispatchEvent(new Event('input'));
  }
  if (event.key === 'Enter') results.querySelector('a')?.focus();
});

for (const table of document.querySelectorAll('.prose table')) {
  const wrapper = document.createElement('div');
  wrapper.className = 'table-scroll';
  table.before(wrapper);
  wrapper.append(table);
  if (wrapper.scrollWidth > wrapper.clientWidth) wrapper.tabIndex = 0;
}

const diagram = document.querySelector('#diagram');
const diagramImage = diagram?.querySelector('img');
const diagramViewport = diagram?.querySelector('.diagram-viewport');
for (const image of document.querySelectorAll('.prose img')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'diagram-zoom';
  button.textContent = '放大图示';
  button.setAttribute('aria-label', '放大图示：' + image.alt);
  button.addEventListener('click', () => {
    diagramImage.src = image.src;
    diagramImage.alt = image.alt;
    diagram.showModal();
    diagramViewport.scrollTo(0, 0);
  });
  image.after(button);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    try {
      field.select();
      if (!document.execCommand('copy')) throw new Error('copy unavailable');
    } finally {
      field.remove();
    }
  }
}

for (const pre of document.querySelectorAll('.prose pre')) {
  const wrapper = document.createElement('div');
  wrapper.className = 'code-block';
  pre.before(wrapper);
  wrapper.append(pre);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy';
  button.textContent = '复制';
  button.setAttribute('aria-label', '复制示例');
  button.addEventListener('click', async () => {
    try {
      await copyText(pre.querySelector('code').textContent);
      button.textContent = '已复制';
    } catch {
      button.textContent = '请手动复制';
    }
    button.focus();
    setTimeout(() => { button.textContent = '复制'; }, 1800);
  });
  wrapper.append(button);
}
