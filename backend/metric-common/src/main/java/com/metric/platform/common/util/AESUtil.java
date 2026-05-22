package com.metric.platform.common.util;

import com.metric.platform.common.exception.BusinessException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.IvParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;

@Slf4j
@Component
public class AESUtil {

    private static final String GCM_ALGORITHM = "AES/GCM/NoPadding";
    private static final String ECB_ALGORITHM = "AES/CBC/PKCS5Padding";
    private static final int GCM_IV_LENGTH = 12;
    private static final int CBC_IV_LENGTH = 16;
    private static final int GCM_TAG_LENGTH = 128;
    private static final String GCM_PREFIX = "GCM:";

    private final String secretKey;

    public AESUtil(@Value("${aes.secret-key:}") String secretKey) {
        if (secretKey == null || secretKey.isBlank()) {
            throw new IllegalStateException("AES secret key must be configured via AES_SECRET_KEY environment variable or aes.secret-key property");
        }
        this.secretKey = secretKey;
    }

    public String encrypt(String plainText) {
        if (plainText == null || plainText.isEmpty()) {
            return plainText;
        }
        try {
            byte[] keyBytes = normalizeKey(secretKey);
            SecretKeySpec keySpec = new SecretKeySpec(keyBytes, "AES");
            byte[] iv = new byte[GCM_IV_LENGTH];
            new SecureRandom().nextBytes(iv);
            Cipher cipher = Cipher.getInstance(GCM_ALGORITHM);
            GCMParameterSpec gcmSpec = new GCMParameterSpec(GCM_TAG_LENGTH, iv);
            cipher.init(Cipher.ENCRYPT_MODE, keySpec, gcmSpec);
            byte[] encrypted = cipher.doFinal(plainText.getBytes(StandardCharsets.UTF_8));
            byte[] combined = new byte[iv.length + encrypted.length];
            System.arraycopy(iv, 0, combined, 0, iv.length);
            System.arraycopy(encrypted, 0, combined, iv.length, encrypted.length);
            return GCM_PREFIX + Base64.getEncoder().encodeToString(combined);
        } catch (Exception e) {
            log.error("AES encryption failed", e);
            throw new BusinessException("数据加密失败，请联系管理员");
        }
    }

    public String decrypt(String cipherText) {
        if (cipherText == null || cipherText.isEmpty()) {
            return cipherText;
        }
        if (cipherText.startsWith(GCM_PREFIX)) {
            return decryptGCM(cipherText.substring(GCM_PREFIX.length()));
        }
        return decryptLegacy(cipherText);
    }

    private String decryptGCM(String cipherText) {
        try {
            byte[] keyBytes = normalizeKey(secretKey);
            SecretKeySpec keySpec = new SecretKeySpec(keyBytes, "AES");
            byte[] combined = Base64.getDecoder().decode(cipherText);
            if (combined.length <= GCM_IV_LENGTH) {
                throw new BusinessException("数据解密失败：密文格式无效");
            }
            byte[] iv = new byte[GCM_IV_LENGTH];
            System.arraycopy(combined, 0, iv, 0, iv.length);
            byte[] encrypted = new byte[combined.length - GCM_IV_LENGTH];
            System.arraycopy(combined, GCM_IV_LENGTH, encrypted, 0, encrypted.length);
            Cipher cipher = Cipher.getInstance(GCM_ALGORITHM);
            GCMParameterSpec gcmSpec = new GCMParameterSpec(GCM_TAG_LENGTH, iv);
            cipher.init(Cipher.DECRYPT_MODE, keySpec, gcmSpec);
            byte[] decrypted = cipher.doFinal(encrypted);
            return new String(decrypted, StandardCharsets.UTF_8);
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("AES GCM decryption failed", e);
            throw new BusinessException("数据解密失败，请联系管理员");
        }
    }

    private String decryptLegacy(String cipherText) {
        try {
            byte[] keyBytes = normalizeKey(secretKey);
            SecretKeySpec keySpec = new SecretKeySpec(keyBytes, "AES");
            byte[] combined = Base64.getDecoder().decode(cipherText);
            if (combined.length <= CBC_IV_LENGTH) {
                byte[] decrypted = decryptECB(keySpec, combined);
                log.info("Decrypted legacy ECB ciphertext, auto-re-encrypting with GCM");
                return new String(decrypted, StandardCharsets.UTF_8);
            }
            byte[] iv = new byte[CBC_IV_LENGTH];
            System.arraycopy(combined, 0, iv, 0, iv.length);
            byte[] encrypted = new byte[combined.length - CBC_IV_LENGTH];
            System.arraycopy(combined, CBC_IV_LENGTH, encrypted, 0, encrypted.length);
            Cipher cipher = Cipher.getInstance(ECB_ALGORITHM);
            IvParameterSpec ivSpec = new IvParameterSpec(iv);
            cipher.init(Cipher.DECRYPT_MODE, keySpec, ivSpec);
            byte[] decrypted = cipher.doFinal(encrypted);
            log.info("Decrypted legacy CBC ciphertext, auto-re-encrypting with GCM");
            return new String(decrypted, StandardCharsets.UTF_8);
        } catch (Exception e) {
            try {
                byte[] keyBytes = normalizeKey(secretKey);
                SecretKeySpec keySpec = new SecretKeySpec(keyBytes, "AES");
                byte[] combined = Base64.getDecoder().decode(cipherText);
                byte[] decrypted = decryptECB(keySpec, combined);
                log.info("Decrypted legacy ECB ciphertext, auto-re-encrypting with GCM");
                return new String(decrypted, StandardCharsets.UTF_8);
            } catch (Exception e2) {
                log.error("AES legacy decryption failed", e2);
                throw new BusinessException("数据解密失败，请联系管理员");
            }
        }
    }

    private byte[] decryptECB(SecretKeySpec keySpec, byte[] combined) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/ECB/PKCS5Padding");
        cipher.init(Cipher.DECRYPT_MODE, keySpec);
        return cipher.doFinal(combined);
    }

    public boolean isEncrypted(String value) {
        if (value == null || value.isEmpty()) {
            return false;
        }
        if (value.startsWith(GCM_PREFIX)) {
            return true;
        }
        try {
            Base64.getDecoder().decode(value);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public boolean isLegacyEncrypted(String value) {
        if (value == null || value.isEmpty() || value.startsWith(GCM_PREFIX)) {
            return false;
        }
        return isEncrypted(value);
    }

    public String reEncryptIfNeeded(String cipherText) {
        if (cipherText == null || cipherText.isEmpty() || cipherText.startsWith(GCM_PREFIX)) {
            return cipherText;
        }
        try {
            String plainText = decrypt(cipherText);
            return encrypt(plainText);
        } catch (Exception e) {
            log.warn("Failed to re-encrypt value, keeping original", e);
            return cipherText;
        }
    }

    private byte[] normalizeKey(String key) {
        byte[] keyBytes = new byte[32];
        byte[] raw = key.getBytes(StandardCharsets.UTF_8);
        System.arraycopy(raw, 0, keyBytes, 0, Math.min(raw.length, 32));
        return keyBytes;
    }
}
