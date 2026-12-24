// Crée un élément : el('button', { class: 'primary', onclick: f }, 'Démarrer')
// Le texte passe par append(), jamais par innerHTML : pas d'injection possible.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key in node && key !== 'list') node[key] = value;
    else if (key === 'class') node.className = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.flat().filter((child) => child !== undefined && child !== null && child !== false));
  return node;
}

// État d'écran commun : chargement, liste vide ou erreur, avec une action possible.
export function message(kind, title, text, action) {
  return el('div', { class: `message ${kind}`, role: kind === 'error' ? 'alert' : 'status' },
    kind === 'loading' && el('div', { class: 'spinner' }),
    el('h2', {}, title),
    text && el('p', {}, text),
    action && el('button', { class: 'primary', onclick: action.run }, action.label));
}
