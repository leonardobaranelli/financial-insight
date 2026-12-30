'use strict';

let serverPromise;

module.exports = async function handler(req, res) {
  try {
    if (!serverPromise) {
      serverPromise = require('../apps/api/dist/serverless')
        .createNestServer()
        .catch((error) => {
          serverPromise = undefined;
          throw error;
        });
    }

    const server = await serverPromise;
    const url = req.url || '/';
    if (!url.startsWith('/api')) {
      const queryIndex = url.indexOf('?');
      const pathname = queryIndex === -1 ? url : url.slice(0, queryIndex);
      const query = queryIndex === -1 ? '' : url.slice(queryIndex);
      const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
      req.url = `/api${normalized === '/' ? '' : normalized}${query}`;
    }

    return server(req, res);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ code: 'INTERNAL' }));
    }
  }
};
