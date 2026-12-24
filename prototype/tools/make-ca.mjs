// PROTOTYPE. Makes the certificates for the stand-in server's HTTPS ports: a private CA with a server certificate that it
// signed, and a self-signed certificate that no CA signed.
// Usage: npm run ca. Run it again when this Mac's addresses change. Each run makes a new CA for the phone to install.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { hosts } from './addresses.mjs';

const out = path.resolve(import.meta.dirname, '../phone-tests/ca');
const at = (name) => path.join(out, name);
const openssl = (...args) => execFileSync('/usr/bin/openssl', args, { stdio: ['ignore', 'ignore', 'pipe'] });

const names = ['localhost', '127.0.0.1', ...hosts().map((h) => h.host)];
// Only this account may read the keys.
process.umask(0o077);
mkdirSync(out, { recursive: true });
// Apple accepts a server certificate only with its names under subjectAltName and with the serverAuth usage.
writeFileSync(at('openssl.cnf'), `[req]
distinguished_name = dn
[dn]
[v3_ca]
basicConstraints = critical, CA:TRUE
keyUsage = critical, keyCertSign, cRLSign
subjectKeyIdentifier = hash
[v3_server]
basicConstraints = critical, CA:FALSE
keyUsage = critical, digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth
subjectAltName = ${names.map((n) => `${net.isIP(n) ? 'IP' : 'DNS'}:${n}`).join(', ')}
`);

const fresh = ['-newkey', 'rsa:2048', '-nodes', '-sha256', '-config', at('openssl.cnf')];
const days = ['-days', '90'];
openssl('req', '-x509', ...fresh, ...days, '-extensions', 'v3_ca', '-subj', '/CN=Glide prototype test CA', '-keyout', at('ca.key'), '-out', at('ca.pem'));
openssl('req', ...fresh, '-subj', '/CN=Glide prototype stand-in server', '-keyout', at('server.key'), '-out', at('server.csr'));
openssl('x509', '-req', '-in', at('server.csr'), '-CA', at('ca.pem'), '-CAkey', at('ca.key'), '-CAcreateserial', '-sha256', ...days,
  '-extfile', at('openssl.cnf'), '-extensions', 'v3_server', '-out', at('server.pem'));
openssl('req', '-x509', ...fresh, ...days, '-extensions', 'v3_server', '-subj', '/CN=Glide prototype self-signed', '-keyout', at('self-signed.key'), '-out', at('self-signed.pem'));
openssl('x509', '-in', at('ca.pem'), '-outform', 'der', '-out', at('ca.crt'));
// A phone will trust this CA, so its key must not stay around to sign anything else.
for (const used of ['ca.key', 'ca.srl', 'server.csr', 'openssl.cnf']) rmSync(at(used), { force: true });

console.log(`Certificates for ${names.join(', ')}
in ${out}, valid for 90 days:
  ca.pem                       the CA, for curl --cacert
  ca.crt                       the CA for a phone to install. The stand-in server offers it at /ca.crt on port 9010.
  server.pem and .key          signed by the CA, for port 9443
  self-signed.pem and .key     signed by no CA, for port 9444
The CA's private key is deleted, so this CA can sign nothing else.`);
