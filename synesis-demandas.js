const iconMap = {
  'pesquisa-mercado': '🔍',
  'lancamento-produto': '🚀',
  'analise-viabilidade': '✅',
  'projeto-marketing': '📈',
  'transformacoes-internas': '⚙️',
  'ajustes-estrategicos': '🎯',
  'projecoes-competitividade': '📊',
  'diagnosticos': '🩺',
  'suporte-decisoes': '🟢'
};

document.addEventListener('DOMContentLoaded', () => {
  const cards = document.querySelectorAll('.demanda-card');
  
  cards.forEach(card => {
    const demanda = card.getAttribute('data-demanda');
    const tooltipText = card.getAttribute('data-tooltip');
    
    card.setAttribute('data-icon', iconMap[demanda] || '');
    
    const tooltip = document.createElement('div');
    tooltip.className = 'tooltip';
    tooltip.textContent = tooltipText;
    card.appendChild(tooltip);
    
    card.addEventListener('click', (e) => {
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      const rect = card.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = e.clientX - rect.left - size / 2 + 'px';
      ripple.style.top = e.clientY - rect.top - size / 2 + 'px';
      card.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
    });
  });
  
  const grid = document.querySelector('.demanda-grid');
  let startX, scrollLeft;
  
  grid.addEventListener('touchstart', (e) => {
    startX = e.touches[0].pageX - grid.offsetLeft;
    scrollLeft = grid.scrollLeft;
  });
  
  grid.addEventListener('touchmove', (e) => {
    if (!startX) return;
    const x = e.touches[0].pageX - grid.offsetLeft;
    const walk = (x - startX) * 2;
    grid.scrollLeft = scrollLeft - walk;
  });
  
  grid.addEventListener('touchend', () => {
    startX = null;
  });
});
