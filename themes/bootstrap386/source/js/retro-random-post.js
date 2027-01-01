(() => {
  const button = document.querySelector('[data-random-posts]');
  if (!button) return;

  const posts = JSON.parse(button.dataset.randomPosts);
  if (!posts.length) return;

  button.addEventListener('click', () => {
    const index = Math.floor(Math.random() * posts.length);
    window.location.assign(posts[index]);
  });
  button.hidden = false;
})();
