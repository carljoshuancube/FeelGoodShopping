/* The shop is live (real accounts and database) at its own web address, and a demo everywhere else. */
const LIVE = !!window.SHOP_BACKEND || (location.protocol === 'https:' && !/claude|anthropic|localhost|github\.io/.test(location.hostname));
const AUTH_URL = '/api/auth/', DATA_URL = '/api/data/';
