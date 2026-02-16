// ============================================================
// key-license-manager — Machine fingerprint
// ============================================================
import os from 'node:os';
import crypto from 'node:crypto';

/**
 * Coleta informações de hardware disponíveis.
 * Retorna um array de strings únicas da máquina.
 */
function collectHardwareInfo(): string[] {
  const parts: string[] = [];

  // Hostname
  parts.push(os.hostname());

  // Platform + arch
  parts.push(os.platform());
  parts.push(os.arch());

  // CPUs — modelo e quantidade
  const cpus = os.cpus();
  if (cpus.length > 0) {
    parts.push(cpus[0].model);
    parts.push(String(cpus.length));
  }

  // Total memory
  parts.push(String(os.totalmem()));

  // Network interfaces — MACs estáveis (exclui loopback e virtuais)
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets).sort()) {
    const ifaces = nets[name];
    if (!ifaces) continue;
    for (const iface of ifaces) {
      if (!iface.internal && iface.mac && iface.mac !== '00:00:00:00:00:00') {
        parts.push(iface.mac);
      }
    }
  }

  // Home directory (contém username)
  parts.push(os.homedir());

  return parts;
}

/**
 * Gera um identificador único da máquina (SHA-256 de hardware info).
 * Retorna string hexadecimal de 64 caracteres.
 */
export function getMachineId(): string {
  const parts = collectHardwareInfo();
  const raw = parts.join('|');
  return crypto.createHash('sha256').update(raw).digest('hex');
}

/**
 * Retorna o hostname da máquina.
 */
export function getHostname(): string {
  return os.hostname();
}
