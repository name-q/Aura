import DysmsapiModule from '@alicloud/dysmsapi20170525';
import * as $OpenApi from '@alicloud/openapi-client';
import * as $Util from '@alicloud/tea-util';
import { PrismaClient } from '@prisma/client';
import { redisClient, ensureRedisConnected } from '../utils/redis.js';
import { logger } from '../utils/logger.js';

// ESM 导入 CJS 包: default 是整个 module.exports，Client 在 .default 上
const DysmsapiClient = (DysmsapiModule as any).default || DysmsapiModule;
const SendSmsRequest = (DysmsapiModule as any).SendSmsRequest;

const prisma = new PrismaClient();

interface SmsConfig {
  accessKeyId: string;
  accessKeySecret: string;
  signName: string;
  templateCode: string;
  endpoint?: string;
}

export type SmsScene = 'login' | 'register' | 'change-phone' | 'reset-password';

export class SmsService {
  /**
   * 从 SystemConfig 读取 SMS 配置
   */
  static async getConfig(): Promise<SmsConfig | null> {
    const row = await prisma.systemConfig.findUnique({
      where: { key: 'cloud:sms:config' },
    });
    if (!row) return null;
    try {
      return JSON.parse(row.value) as SmsConfig;
    } catch {
      return null;
    }
  }

  /**
   * 检查 SMS 是否已启用
   */
  static async isEnabled(): Promise<boolean> {
    const row = await prisma.systemConfig.findUnique({
      where: { key: 'cloud:sms:enabled' },
    });
    return row?.value === 'true';
  }

  /**
   * 创建阿里云 SMS 客户端
   */
  private static createClient(cfg: SmsConfig) {
    const openApiConfig = new $OpenApi.Config({
      accessKeyId: cfg.accessKeyId,
      accessKeySecret: cfg.accessKeySecret,
    });
    openApiConfig.endpoint = cfg.endpoint || 'dysmsapi.aliyuncs.com';
    return new DysmsapiClient(openApiConfig);
  }

  /**
   * 发送验证码（支持场景区分）
   */
  static async sendVerificationCode(
    phone: string,
    scene: SmsScene = 'login'
  ): Promise<{ success: boolean; message: string }> {
    await ensureRedisConnected();

    // 频率限制：60秒内不能重复发送（按场景隔离）
    const limitKey = `sms:limit:${scene}:${phone}`;
    const limited = await redisClient.get(limitKey);
    if (limited) {
      return { success: false, message: '发送过于频繁，请60秒后再试' };
    }

    // 获取配置
    const cfg = await this.getConfig();
    if (!cfg) {
      return { success: false, message: '短信服务未配置' };
    }

    // 生成6位验证码
    const code = String(Math.floor(100000 + Math.random() * 900000));

    // 调用阿里云发送
    try {
      const client = this.createClient(cfg);
      const sendSmsRequest = new SendSmsRequest({
        phoneNumbers: phone,
        signName: cfg.signName,
        templateCode: cfg.templateCode,
        templateParam: JSON.stringify({ code }),
      });
      const runtime = new $Util.RuntimeOptions({});
      const result = await client.sendSmsWithOptions(sendSmsRequest, runtime);

      if (result.body?.code !== 'OK') {
        logger.error('SMS send failed:', result.body);
        return { success: false, message: result.body?.message || '短信发送失败' };
      }
    } catch (err: any) {
      logger.error('SMS send error:', err);
      return { success: false, message: '短信发送失败，请稍后重试' };
    }

    // 存储验证码到 Redis，TTL 5分钟（按场景隔离）
    const codeKey = `sms:code:${scene}:${phone}`;
    await redisClient.set(codeKey, code, { EX: 300 });

    // 设置频率限制，TTL 60秒
    await redisClient.set(limitKey, '1', { EX: 60 });

    logger.info(`SMS code sent to ${phone} (scene: ${scene})`);
    return { success: true, message: '验证码已发送' };
  }

  /**
   * 校验验证码（支持场景区分）
   */
  static async verifyCode(
    phone: string,
    code: string,
    scene: SmsScene = 'login'
  ): Promise<{ success: boolean; message: string }> {
    await ensureRedisConnected();

    const codeKey = `sms:code:${scene}:${phone}`;
    const storedCode = await redisClient.get(codeKey);

    if (!storedCode) {
      return { success: false, message: '验证码已过期，请重新获取' };
    }

    if (storedCode !== code) {
      return { success: false, message: '验证码错误' };
    }

    // 验证成功，删除 key
    await redisClient.del(codeKey);
    return { success: true, message: '验证成功' };
  }

  /**
   * 校验验证码（不消耗，仅检查是否正确）
   */
  static async checkCode(
    phone: string,
    code: string,
    scene: SmsScene = 'login'
  ): Promise<{ success: boolean; message: string }> {
    await ensureRedisConnected();

    const codeKey = `sms:code:${scene}:${phone}`;
    const storedCode = await redisClient.get(codeKey);

    if (!storedCode) {
      return { success: false, message: '验证码已过期，请重新获取' };
    }

    if (storedCode !== code) {
      return { success: false, message: '验证码错误' };
    }

    // 验证成功，不删除 key（不消耗验证码）
    return { success: true, message: '验证成功' };
  }

  /**
   * 发送测试短信
   */
  static async sendTestSms(phone: string): Promise<{ success: boolean; message: string }> {
    const cfg = await this.getConfig();
    if (!cfg) {
      return { success: false, message: '短信服务未配置，请先保存配置' };
    }

    try {
      const client = this.createClient(cfg);
      const sendSmsRequest = new SendSmsRequest({
        phoneNumbers: phone,
        signName: cfg.signName,
        templateCode: cfg.templateCode,
        templateParam: JSON.stringify({ code: '123456' }),
      });
      const runtime = new $Util.RuntimeOptions({});
      const result = await client.sendSmsWithOptions(sendSmsRequest, runtime);

      if (result.body?.code !== 'OK') {
        return { success: false, message: result.body?.message || '发送失败' };
      }

      return { success: true, message: '测试短信已发送' };
    } catch (err: any) {
      logger.error('SMS test error:', err);
      return { success: false, message: err.message || '发送失败' };
    }
  }
}
