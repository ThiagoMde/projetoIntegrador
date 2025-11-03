/**
 * Sistema de Denúncias Anônimas - Governo da Paraíba
 * Arquivo: server.js
 * Descrição: Servidor principal Node.js com Express
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');
const path = require('path');

// Importar rotas
const denunciasRoutes = require('./routes/denuncias');
const estatisticasRoutes = require('./routes/estatisticas');
const adminRoutes = require('./routes/admin');

// Importar middlewares
const errorHandler = require('./middlewares/errorHandler');
const logger = require('./middlewares/logger');

// Carregar variáveis de ambiente
dotenv.config();

// Criar aplicação Express
const app = express();

/* ============================================
   CONFIGURAÇÕES DE SEGURANÇA
   ============================================ */

// Helmet - Proteção de headers HTTP
app.use(helmet());

// CORS - Permitir requisições cross-origin
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true
}));

// Rate Limiting - Limitar requisições por IP
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // Máximo de 100 requisições por IP
    message: 'Muitas requisições deste IP, tente novamente em 15 minutos.'
});
app.use('/api/', limiter);

/* ============================================
   MIDDLEWARES
   ============================================ */

// Body parser - Parse JSON e URL encoded
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Morgan - Logging de requisições HTTP
app.use(morgan('combined'));

// Logger customizado
app.use(logger);

// Servir arquivos estáticos
app.use(express.static(path.join(__dirname, '../public')));

/* ============================================
   ROTAS DA API
   ============================================ */

// Rota raiz
app.get('/', (req, res) => {
    res.json({
        message: 'API Sistema de Denúncias - Governo da Paraíba',
        version: '1.0.0',
        status: 'online',
        endpoints: {
            denuncias: '/api/denuncias',
            estatisticas: '/api/estatisticas',
            admin: '/api/admin'
        }
    });
});

// Health check
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Rotas da API
app.use('/api/denuncias', denunciasRoutes);
app.use('/api/estatisticas', estatisticasRoutes);
app.use('/api/admin', adminRoutes);

/* ============================================
   TRATAMENTO DE ERROS
   ============================================ */

// Rota não encontrada (404)
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Rota não encontrada',
        path: req.path
    });
});

// Error handler global
app.use(errorHandler);

/* ============================================
   INICIALIZAÇÃO DO SERVIDOR
   ============================================ */

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

app.listen(PORT, () => {
    console.log('='.repeat(50));
    console.log(`🚀 Servidor rodando em ${NODE_ENV} mode`);
    console.log(`📡 Porta: ${PORT}`);
    console.log(`🌐 URL: http://localhost:${PORT}`);
    console.log(`⏰ Iniciado em: ${new Date().toLocaleString('pt-BR')}`);
    console.log('='.repeat(50));
});

// Tratamento de erros não capturados
process.on('unhandledRejection', (err) => {
    console.error('❌ Erro não tratado:', err);
    // Fechar servidor gracefully
    server.close(() => process.exit(1));
});

module.exports = app;