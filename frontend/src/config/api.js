const { protocol, hostname, port } = window.location;

const isVercel =
  hostname.endsWith('.vercel.app') ||
  import.meta.env.VITE_USE_SAME_ORIGIN_API === 'true';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL !== undefined
    ? import.meta.env.VITE_API_BASE_URL
    : isVercel || port === '3000'
      ? ''
      : `${protocol}//${hostname}:11461`;

export default API_BASE_URL;
