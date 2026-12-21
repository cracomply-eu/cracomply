'use strict';
/**
 * Process-wide Node.js network isolation preload (--require).
 * Blocks all outbound non-loopback connections across fetch, http/https, net, tls, and dns.
 */
const http = require('http');
const https = require('https');
const net = require('net');
const tls = require('tls');
const dns = require('dns');

const LOOPBACK_HOSTS = new Set(['127.0.0.1', '::1', 'localhost', '[::1]', '']);

function isLoopbackHost(host) {
  if (!host) return true;
  const h = String(host).trim().toLowerCase();
  if (LOOPBACK_HOSTS.has(h)) return true;
  if (h.startsWith('127.')) return true;
  return false;
}

function extractHost(target) {
  if (!target) return '';
  if (typeof target === 'string') {
    try {
      const u = new URL(target);
      return u.hostname || '';
    } catch {
      return target.split(':')[0];
    }
  }
  if (target instanceof URL) return target.hostname || '';
  if (typeof target === 'object') {
    if (target.hostname) return String(target.hostname);
    if (target.host) return String(target.host).split(':')[0];
    if (target.path) return ''; // Unix domain socket / named pipe
  }
  return '';
}

function blockErr(kind, host) {
  const err = new Error('ERR_NET_ISOLATED: External network access blocked (' + kind + ' -> ' + host + ')');
  err.code = 'ERR_NET_ISOLATED';
  return err;
}

// 1. Block globalThis.fetch
if (typeof globalThis.fetch === 'function') {
  const origFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = function isolatedFetch(input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : String(input || ''));
    const host = extractHost(urlStr);
    if (!isLoopbackHost(host)) {
      return Promise.reject(blockErr('fetch', host));
    }
    return origFetch(input, init);
  };
}

// 2. Block http/https request & get
for (const [name, mod] of [['http', http], ['https', https]]) {
  const origReq = mod.request.bind(mod);
  mod.request = function isolatedRequest(urlOrOpts, ...rest) {
    const host = extractHost(urlOrOpts);
    if (!isLoopbackHost(host)) {
      throw blockErr(name + '.request', host);
    }
    return origReq(urlOrOpts, ...rest);
  };
  const origGet = mod.get.bind(mod);
  mod.get = function isolatedGet(urlOrOpts, ...rest) {
    const host = extractHost(urlOrOpts);
    if (!isLoopbackHost(host)) {
      throw blockErr(name + '.get', host);
    }
    return origGet(urlOrOpts, ...rest);
  };
}

// 3. Block net.Socket.prototype.connect & tls.connect
const origSocketConnect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function isolatedSocketConnect(...args) {
  let host = '';
  if (args.length > 0) {
    const a0 = args[0];
    if (Array.isArray(a0) && a0.length > 0 && typeof a0[0] === 'object') {
      host = extractHost(a0[0]);
    } else if (typeof a0 === 'object' && a0 !== null) {
      host = extractHost(a0);
    } else if (typeof a0 === 'number' && typeof args[1] === 'string') {
      host = args[1];
    }
  }
  if (host && !isLoopbackHost(host)) {
    throw blockErr('net.Socket.connect', host);
  }
  return origSocketConnect.apply(this, args);
};

const origTlsConnect = tls.connect.bind(tls);
tls.connect = function isolatedTlsConnect(...args) {
  let host = '';
  if (args.length > 0 && typeof args[0] === 'object' && args[0] !== null) {
    host = extractHost(args[0]);
  } else if (typeof args[1] === 'string') {
    host = args[1];
  }
  if (host && !isLoopbackHost(host)) {
    throw blockErr('tls.connect', host);
  }
  return origTlsConnect(...args);
};

// 4. Block dns.lookup & dns.resolve
const origLookup = dns.lookup.bind(dns);
dns.lookup = function isolatedDnsLookup(hostname, ...rest) {
  if (!isLoopbackHost(hostname)) {
    const cb = rest[rest.length - 1];
    const err = blockErr('dns.lookup', hostname);
    if (typeof cb === 'function') return process.nextTick(() => cb(err));
    throw err;
  }
  return origLookup(hostname, ...rest);
};

if (dns.promises && typeof dns.promises.lookup === 'function') {
  const origPLookup = dns.promises.lookup.bind(dns.promises);
  dns.promises.lookup = function isolatedDnsPromisesLookup(hostname, ...rest) {
    if (!isLoopbackHost(hostname)) {
      return Promise.reject(blockErr('dns.promises.lookup', hostname));
    }
    return origPLookup(hostname, ...rest);
  };
}

process.env.CRACOMPLY_NODE_NET_PRELOAD_ACTIVE = '1';
