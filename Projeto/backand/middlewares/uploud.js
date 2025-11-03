/**
 * Sistema de Denúncias Anônimas - Governo da Paraíba
 * Arquivo: middlewares/upload.js
 * Descrição: Middleware para upload de arquivos com Multer
 */

const multer = require('multer');
const path = require('path');
const { generateUniqueFileName, isValidFileType } = require('../utils/helpers');

/* ============================================
   CONFIGURAÇÃO DE ARMAZENAMENTO
   ============================================ */

const storage = multer.diskStorage({
    // Define onde os arquivos serão salvos
    destination: (req, file, cb) => {
        const uploadPath = process.env.UPLOAD_PATH || './uploads';
        cb(null, uploadPath);
    },
    
    // Define o nome do arquivo
    filename: (req, file, cb) => {
        const uniqueName = generateUniqueFileName(file.originalname);
        cb(null, uniqueName);
    }
});

/* ============================================
   FILTRO DE ARQUIVOS
   ============================================ */

const fileFilter = (req, file, cb) => {
    // Verifica se o tipo de arquivo é permitido
    if (isValidFileType(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Tipo de arquivo não permitido. Use PDF, JPG, PNG, DOC ou DOCX.'), false);
    }
};

/* ============================================
   CONFIGURAÇÃO DO MULTER
   ============================================ */

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB padrão
        files: 5 // Máximo 5 arquivos por requisição
    }
});

/* ============================================
   TRATAMENTO DE ERROS
   ============================================ */

const handleMulterError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                message: 'Arquivo muito grande. Tamanho máximo: 10MB'
            });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({
                success: false,
                message: 'Muitos arquivos. Máximo: 5 arquivos'
            });
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return res.status(400).json({
                success: false,
                message: 'Campo de arquivo inesperado'
            });
        }
    }
    
    if (err) {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }
    
    next();
};

module.exports = upload;
module.exports.handleMulterError = handleMulterError;