const { decodeHTML } = require('entities');
const { stripHTML } = require('hexo-util');

function countWords(html) {
  const content = (html || '')
    .replace(/<(script|style|pre)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<\/?(?:p|div|li|td|th|br|h[1-6])\b[^>]*>/gi, ' ');
  const text = decodeHTML(stripHTML(content));
  const words = text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:[’'-][\p{L}\p{M}\p{N}]+)*/gu);
  return words ? words.length : 0;
}

hexo.extend.helper.register('website_statistics', function () {
  const stats = {
    since: null,
    posts: this.site.posts.length,
    words: 0,
    categories: this.site.categories.length,
    updated: null
  };

  this.site.posts.forEach(post => {
    const updated = post.updated && (!post.date || post.updated > post.date)
      ? post.updated : post.date;
    stats.words += countWords(post.content);
    if (post.date && (!stats.since || post.date < stats.since)) {
      stats.since = post.date;
    }
    if (updated && (!stats.updated || updated > stats.updated)) {
      stats.updated = updated;
    }
  });

  return stats;
});
