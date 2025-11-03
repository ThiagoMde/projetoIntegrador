/**
 * Sistema de Denúncias Anônimas - Governo da Paraíba
 * Arquivo: routes/denuncias.js
 * Descrição: Rotas para gerenciamento de denúncias
 */

const express = require('express');
const router = express.Router();
const denunciasController = require('../controllers/denunciasController');
const { validarDenuncia } = require('../middlewares/validators');
const upload = require('../middlewares/upload');

/* ============================================
   ROTAS PÚBLICAS
   ============================================ */

/**
 * @route   POST /api/denuncias
 * @desc    Criar nova denúncia anônima
 * @access  Público
 */
router.post('/', 
    upload.array('arquivos', 5), 
    validarDenuncia, 
    denunciasController.criarDenuncia
);

/**
 * @route   GET /api/denuncias/protocolo/:protocolo
 * @desc    Consultar denúncia por protocolo
 * @access  Público
 */
router.get('/protocolo/:protocolo', 
    denunciasController.consultarPorProtocolo
);

/**
 * @route   GET /api/denuncias/categorias
 * @desc    Listar categorias disponíveis
 * @access  Público
 */
router.get('/categorias', 
    denunciasController.listarCategorias
);

/* ============================================
   ROTAS ADMINISTRATIVAS
   ============================================ */

/**
 * @route   GET /api/denuncias
 * @desc    Listar todas as denúncias (paginado)
 * @access  Admin
 */
router.get('/', 
    denunciasController.listarDenuncias
);

/**
 * @route   GET /api/denuncias/:id
 * @desc    Obter detalhes de uma denúncia específica
 * @access  Admin
 */
router.get('/:id', 
    denunciasController.obterDenuncia
);

/**
 * @route   PUT /api/denuncias/:id/status
 * @desc    Atualizar status de uma denúncia
 * @access  Admin
 */
router.put('/:id/status', 
    denunciasController.atualizarStatus
);

/**
 * @route   POST /api/denuncias/:id/observacao
 * @desc    Adicionar observação interna à denúncia
 * @access  Admin
 */
router.post('/:id/observacao', 
    denunciasController.adicionarObservacao
);

/**
 * @route   DELETE /api/denuncias/:id
 * @desc    Excluir denúncia (soft delete)
 * @access  Admin
 */
router.delete('/:id', 
    denunciasController.excluirDenuncia
);

module.exports = router;