hexo.extend.generator.register('reading-history', locals => {
  const urlFor = hexo.extend.helper.get('url_for');
  const posts = locals.posts.toArray()
    .filter(post => post.published)
    .map(post => [
      urlFor.call({ config: hexo.config }, post.path, { relative: false }),
      post.page_title || post.title
    ]);

  return { path: 'reading-history-posts.json', data: JSON.stringify(posts) };
});
