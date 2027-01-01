const layout = 'not-found';
const path = '404.html';
const siteRoot = hexo.config.root;

// A standalone route keeps the error document out of post and page collections.
hexo.extend.generator.register(layout, () => ({
  path,
  layout,
  data: { layout, title: '404 — File not found' }
}));

hexo.extend.injector.register('head_end', `
  <meta name="robots" content="noindex">
  <link rel="stylesheet" href="${siteRoot}css/retro-not-found.css">
`, layout);

// GitHub Pages uses 404.html itself. Give Hexo's local server the same fallback
// after its regular routes and static file handlers have had a chance to respond.
hexo.extend.filter.register('server_middleware', function (app) {
  app.use(siteRoot, (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();

    const document = this.route.get(path);
    if (!document) return next();

    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (req.method === 'HEAD') return res.end();
    document.on('error', next).pipe(res);
  });
}, 20);
