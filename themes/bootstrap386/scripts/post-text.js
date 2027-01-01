const { createHash } = require('node:crypto');
const { parseDocument, DomUtils } = require('htmlparser2');

const blockTags = new Set([
  'address', 'article', 'aside', 'blockquote', 'dd', 'div', 'dl', 'dt',
  'figcaption', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'section', 'table'
]);
const omittedTags = new Set([
  'audio', 'button', 'embed', 'form', 'iframe', 'nav', 'noscript', 'object',
  'script', 'select', 'style', 'svg', 'template', 'textarea', 'video'
]);

function textPath(post) {
  const date = post.date.format('YYYY-MM-DD');
  const slug = post.slug.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').slice(0, 70).replace(/^-|-$/g, '') || 'post';
  const id = createHash('sha256').update(post.path).digest('hex').slice(0, 12);
  return `downloads/posts/${date}-${slug}-${id}.txt`;
}

function linkText(label, href, permalink) {
  if (!href || href === '#') return label;
  try {
    const url = new URL(href, permalink);
    if (!['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol)) return label;
    if (label.trim() === href || label.trim() === url.href) return label;
    return label.trim() ? `${label.trimEnd()} (${url.href})` : url.href;
  } catch {
    return label;
  }
}

function codeText(node) {
  if (node.type === 'text') return node.data;
  if (node.name === 'br') return '\n';
  if (node.type !== 'tag') return '';
  return node.children.map(codeText).join('');
}

function tidy(text) {
  // Indented list continuations and preformatted code already have intentional spacing.
  return text.split('\n').map(line => line.startsWith('  ') ? line : line.trim())
    .join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '');
}

function plainText(html, permalink) {
  function children(node) {
    return node.children.reduce((text, child) => {
      const next = render(child);
      return text + (text.endsWith(' ') && next.startsWith(' ') ? next.slice(1) : next);
    }, '');
  }

  function listText(node) {
    const ordered = node.name === 'ol';
    const items = node.children.filter(child => child.name === 'li');
    const reversed = node.attribs.reversed !== undefined;
    let number = Number(node.attribs.start ?? (reversed ? items.length : 1));
    const lines = items.map(item => {
      number = Number(item.attribs.value ?? number);
      const marker = ordered ? `${number}. ` : '- ';
      number += reversed ? -1 : 1;
      const indent = ' '.repeat(marker.length);
      return marker + tidy(children(item)).replace(/\n(?=.)/g, `\n${indent}`);
    });
    return `\n\n${lines.join('\n')}\n\n`;
  }

  function render(node) {
    if (node.type === 'text') return node.data.replace(/[ \t\r\n\f]+/g, ' ');
    if (node.type !== 'tag' || omittedTags.has(node.name)) return '';
    const { name, attribs } = node;
    if (attribs.hidden !== undefined || attribs['aria-hidden'] === 'true') return '';

    if (name === 'br') return '\n';
    if (name === 'hr') return '\n\n';
    if (name === 'ul' || name === 'ol') return listText(node);
    if (name === 'img') return attribs.alt ? `[Image: ${attribs.alt}]` : '';
    if (name === 'input' && attribs.type === 'checkbox') {
      return attribs.checked !== undefined ? '[x] ' : '[ ] ';
    }
    if (name === 'a') {
      if (attribs.class?.split(/\s+/).includes('headerlink')) return '';
      return linkText(children(node), attribs.href, permalink);
    }
    if (name === 'pre') {
      const code = codeText(node).replace(/\r\n?/g, '\n').replace(/\n$/, '');
      return `\n\n${code.split('\n').map(line => `    ${line}`).join('\n')}\n\n`;
    }
    if (name === 'tr') {
      const cells = node.children.filter(child => child.name === 'td' || child.name === 'th');
      return cells.map(cell => children(cell).trim()).join(' | ') + '\n';
    }
    if (name === 'figure' && attribs.class?.split(/\s+/).includes('highlight')) {
      // Hexo highlights code in a table with a separate line-number gutter.
      const code = DomUtils.findOne(child => child.name === 'td' && child.attribs.class === 'code', node.children);
      const pre = code && DomUtils.findOne(child => child.name === 'pre', code.children);
      const caption = node.children.find(child => child.name === 'figcaption');
      if (pre) return (caption ? render(caption) : '') + render(pre);
    }
    const text = children(node);
    return blockTags.has(name) ? `\n\n${text}\n\n` : text;
  }

  return tidy(children(parseDocument(html)));
}

// Keep readable TeX before hexo-filter-mathjax replaces formulas with SVG (priority 5).
hexo.extend.filter.register('after_post_render', data => {
  if (data.mathjax || hexo.config.mathjax?.every_page) data.postTextSource = data.content;
}, 4);

let exportDetails = new Map();

hexo.extend.generator.register('post-text', async locals => {
  const details = new Map();
  const catalog = [];
  const search = {};
  const urlFor = path => hexo.extend.helper.get('url_for').call({ config: hexo.config }, path, { relative: false });
  const downloads = await Promise.all(locals.posts.toArray().map(async post => {
    let html = post.postTextSource ?? post.content ?? '';
    if (post.postTextSource == null && html.includes('<mjx-container')) {
      // A post cached before this script was installed has no pre-MathJax copy.
      const rendered = await hexo.post.render(post.full_source, {
        ...post,
        content: post._content,
        asset_dir: post.asset_dir,
        permalink: post.permalink
      });
      html = rendered.postTextSource ?? html;
    }
    const body = plainText(html, post.permalink);
    const path = textPath(post);
    const published = post.date.format('YYYY-MM-DD');
    const header = `${post.page_title || post.title}\nPublished: ${published}\n${post.permalink}`;
    const data = body ? `${header}\n\n${body}\n` : `${header}\n`;
    if (post.published) {
      const id = path.slice('downloads/posts/'.length, -'.txt'.length);
      catalog.push({
        id,
        title: post.page_title || post.title,
        date: published,
        url: urlFor(post.path),
        text: urlFor(path),
        categories: post.categories.map(category => category.name),
        tags: post.tags.map(tag => tag.name)
      });
      search[id] = body;
    }
    details.set(path, {
      filename: path.slice(path.lastIndexOf('/') + 1),
      published,
      bytes: Buffer.byteLength(data, 'utf8')
    });
    return { path, data };
  }));
  exportDetails = details;
  catalog.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  const pages = locals.pages.toArray().filter(page => page.published !== false && !page.draft).map(page => ({
    path: page.path.replace(/(?:\/?index\.html|\/)$/, ''),
    title: page.title,
    url: urlFor(page.path),
    text: plainText(page.content || '', page.permalink)
  }));
  const stats = hexo.extend.helper.get('website_statistics').call({ site: {
    posts: locals.posts.filter(post => post.published),
    categories: locals.categories
  } });
  return [
    ...downloads,
    { path: 'terminal/catalog.json', data: JSON.stringify({ posts: catalog, pages, words: stats.words, updated: stats.updated }) },
    { path: 'terminal/search.json', data: JSON.stringify(search) }
  ];
});

hexo.extend.helper.register('post_text_download', function (post) {
  return this.url_for(textPath(post), { relative: false });
});

hexo.extend.helper.register('post_text_details', function (post) {
  return exportDetails.get(textPath(post));
});
