// ============================================================
// key-license-manager — License local storage
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { encrypt, decrypt, hmacSign, hmacVerify } from '../crypto/encryption';
import type { LocalLicenseData } from '../types';

const DEFAULT_FILE_NAME = '.license';

export class LicenseStorage {
  private filePath: string;
  private secret: string;

  /**
   * @param secret  Segredo para criptografia e HMAC
   * @param storagePath Caminho completo do arquivo de licença (opcional)
   */
  constructor(secret: string, storagePath?: string) {
    this.secret = secret;
    this.filePath = storagePath ?? path.join(process.cwd(), DEFAULT_FILE_NAME);
  }

  /**
   * Salva licença localmente criptografada.
   */
  save(data: Omit<LocalLicenseData, 'signature'>): void {
    const payload: LocalLicenseData = {
      ...data,
      signature: '', // placeholder
    };

    // Gera assinatura do conteúdo (sem o campo signature)
    const contentToSign = JSON.stringify({
      key: data.key,
      plan: data.plan,
      product: data.product,
      machineId: data.machineId,
      activatedAt: data.activatedAt,
      expiresAt: data.expiresAt,
    });
    payload.signature = hmacSign(contentToSign, this.secret);

    const encrypted = encrypt(JSON.stringify(payload), this.secret);

    // Garante que o diretório existe
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(this.filePath, encrypted, 'utf8');
  }

  /**
   * Carrega e descriptografa a licença local.
   * Retorna null se arquivo não existe ou é inválido.
   */
  load(): LocalLicenseData | null {
    if (!fs.existsSync(this.filePath)) {
      return null;
    }

    try {
      const encrypted = fs.readFileSync(this.filePath, 'utf8');
      const decrypted = decrypt(encrypted, this.secret);
      const data: LocalLicenseData = JSON.parse(decrypted);

      // Verifica integridade via HMAC
      const contentToVerify = JSON.stringify({
        key: data.key,
        plan: data.plan,
        product: data.product,
        machineId: data.machineId,
        activatedAt: data.activatedAt,
        expiresAt: data.expiresAt,
      });

      if (!hmacVerify(contentToVerify, data.signature, this.secret)) {
        return null; // Adulterado
      }

      return data;
    } catch {
      return null; // Arquivo corrompido ou segredo errado
    }
  }

  /**
   * Remove o arquivo de licença local.
   */
  remove(): void {
    if (fs.existsSync(this.filePath)) {
      fs.unlinkSync(this.filePath);
    }
  }

  /**
   * Verifica se o arquivo de licença existe.
   */
  exists(): boolean {
    return fs.existsSync(this.filePath);
  }
}
