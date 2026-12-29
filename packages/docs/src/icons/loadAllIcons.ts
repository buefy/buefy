/**
 * Adds the icons that the site itself doesn't use, for an example where readers type the name of
 * one. Call it when such a field gets the focus: hardly anybody needs them.
 */
export const loadAllIcons = () => import('virtual:other-icons.css')
