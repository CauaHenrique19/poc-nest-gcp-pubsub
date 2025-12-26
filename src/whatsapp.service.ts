import { Injectable, Logger } from '@nestjs/common';
import { Client, LocalAuth } from 'whatsapp-web.js';
import * as qrcode from 'qrcode';

@Injectable()
export class WhatsappService {
  private client: Client;
  private readonly logger = new Logger(WhatsappService.name);

  constructor() {
    this.initializeClient();
  }

  private initializeClient() {
    this.client = new Client({
      authStrategy: new LocalAuth(),
      puppeteer: {
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      },
    });

    this.client.on('qr', async (qr) => {
      this.logger.log('QR Code gerado, escaneie no WhatsApp');
      const qrCodeAscii = await qrcode.toString(qr, { type: 'terminal' });
      console.log(qrCodeAscii);
    });

    this.client.on('ready', () => {
      this.logger.log('WhatsApp Web conectado!');
    });

    this.client.on('error', (error) => {
      this.logger.error('Erro WhatsApp:', error);
    });

    // this.client.on('message', (message) => {
    //   console.log(message);
    // });

    this.client.initialize();
  }

  async sendMessage(mensagem: string): Promise<void> {
    //const numero = `5518997977698@c.us`;
    const numero = `5521966941486@c.us`;
    try {
      const mensagemFormatada = mensagem.replace(/\\n/g, '\n');
      await this.client.sendMessage(numero, mensagemFormatada);
      this.logger.log(`Mensagem enviada para ${numero}`);
    } catch (error) {
      this.logger.error(`Erro ao enviar para ${numero}:`, error);
      throw error;
    }
  }

  async isConnected(): Promise<boolean> {
    return this.client.pupPage !== null;
  }
}
