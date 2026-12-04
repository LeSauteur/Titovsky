const menu = document.querySelector('.menu-button');
const navigation = document.getElementById('primary-nav');

if (menu && navigation) {
  menu.hidden = false;
  function setMenu(expanded) {
    menu.setAttribute('aria-expanded', String(expanded));
  }
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
  navigation.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.offsetWidth > 0 && menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });
}

for (const showcase of document.querySelectorAll('[data-showcase]')) {
  const toolbar = showcase.querySelector('.showcase-filter');
  const filter = toolbar.querySelector('select');
  const count = toolbar.querySelector('[role="status"]');
  const cards = showcase.querySelectorAll('[data-category]');

  function update() {
    let visible = 0;
    for (const card of cards) {
      card.hidden = filter.value !== 'all' && card.dataset.category !== filter.value;
      if (!card.hidden) visible += 1;
    }
    count.textContent = `Показано: ${visible} из ${cards.length}`;
  }
  update();
  toolbar.hidden = false;
  filter.addEventListener('change', update);
}
