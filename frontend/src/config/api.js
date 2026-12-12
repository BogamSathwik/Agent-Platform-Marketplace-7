const { protocol, hostname } = window.location;

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || `${protocol}//${hostname}:11461`;

export default API_BASE_URL;
