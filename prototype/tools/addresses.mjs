// PROTOTYPE. Every name and address at which a phone may reach this Mac, for the phone tests.
import { execFileSync } from 'node:child_process';
import os from 'node:os';

function run(file, ...args) {
  try {
    return execFileSync(file, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

export function hosts() {
  const tailscale = (...args) => run('/usr/local/bin/tailscale', ...args);
  const name = run('/usr/sbin/scutil', '--get', 'LocalHostName');
  const [tail4, tail6] = [tailscale('ip', '-4'), tailscale('ip', '-6')];
  const tailName = JSON.parse(tailscale('status', '--json') || '{}').Self?.DNSName?.replace(/\.$/, '');
  const lan = Object.values(os.networkInterfaces()).flat().filter((i) => i.family === 'IPv4' && !i.internal && i.address !== tail4);
  return [
    ...lan.map((i) => ({ kind: 'Private address', host: i.address })),
    name && { kind: '.local name', host: `${name}.local` },
    // Works only where the router's DNS knows this Mac.
    name && { kind: 'Bare name', host: name },
    tail4 && { kind: 'Tailscale address', host: tail4 },
    tail6 && { kind: 'Tailscale IPv6 address', host: tail6 },
    tailName && { kind: 'Tailscale name', host: tailName },
  ].filter(Boolean);
}

export const inUrl = (host) => (host.includes(':') ? `[${host}]` : host);
