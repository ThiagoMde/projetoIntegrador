/**
 * Sistema de Denúncias Anônimas - Governo da Paraíba
 * Arquivo: controllers/denunciasController.js
 * Descrição: Controlador com lógica de negócio para denúncias
 */

const Denuncia = require('../models/Denuncia');
const { gerarProtocolo, enviarNotificacao } = require('../utils/helpers');
const asyncHandler = require('../middlewares/asyncHandler');

/* ============================================
   CRIAR NOVA DENÚNCIA
   ============================================ */

/**
 * @desc    Criar nova denúncia anônima
 * @route   POST /api/denuncias
 * @access  Público
 */
exports.criarDenuncia = asyncHandler(async (req, res) => {
    const {
        categoria,
        orgao,
        local,
        descricao,
        contato
    } = req.body;

    // Gerar protocolo único
    const protocolo = gerarProtocolo();

    // Processar arquivos anexados
    const arquivos = req.files ? req.files.map(file => ({
        nome: file.originalname,
        caminho: file.path,
        tamanho: file.size,
        tipo: file.mimetype
    })) : [];

    // Criar denúncia no banco de dados
    const denuncia = await Denuncia.create({
        protocolo,
        categoria,
        orgao,
        local,
        descricao,
        contato,
        arquivos,
        status: 'Pendente',
        dataRegistro: new Date(),
        ip: req.ip, // Armazenado apenas para segurança, não vinculado ao denunciante
        userAgent: req.get('user-agent')
    });

    // Enviar notificação para equipe responsável
    await enviarNotificacao({
        tipo: 'nova_denuncia',
        protocolo,
        categoria
    });

    // Log da operação
    console.log(`✅ Nova denúncia criada: ${protocolo}`);

    res.status(201).json({
        success: true,
        message: 'Denúncia registrada com sucesso',
        data: {
            protocolo,
            dataRegistro: denuncia.dataRegistro,
            status: denuncia.status
        }
    });
});

/* ============================================
   CONSULTAR DENÚNCIA POR PROTOCOLO
   ============================================ */

/**
 * @desc    Consultar denúncia por protocolo
 * @route   GET /api/denuncias/protocolo/:protocolo
 * @access  Público
 */
exports.consultarPorProtocolo = asyncHandler(async (req, res) => {
    const { protocolo } = req.params;

    // Buscar denúncia
    const denuncia = await Denuncia.findOne({ protocolo });

    if (!denuncia) {
        return res.status(404).json({
            success: false,
            message: 'Protocolo não encontrado'
        });
    }

    // Retornar apenas informações públicas
    res.status(200).json({
        success: true,
        data: {
            protocolo: denuncia.protocolo,
            categoria: denuncia.categoria,
            orgao: denuncia.orgao,
            local: denuncia.local,
            descricao: denuncia.descricao,
            status: denuncia.status,
            dataRegistro: denuncia.dataRegistro,
            dataAtualizacao: denuncia.dataAtualizacao,
            arquivos: denuncia.arquivos.map(a => a.nome)
        }
    });
});

/* ============================================
   LISTAR TODAS AS DENÚNCIAS (ADMIN)
   ============================================ */

/**
 * @desc    Listar todas as denúncias com paginação
 * @route   GET /api/denuncias
 * @access  Admin
 */
exports.listarDenuncias = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status;
    const categoria = req.query.categoria;

    // Construir filtros
    const filtros = {};
    if (status) filtros.status = status;
    if (categoria) filtros.categoria = categoria;

    // Buscar denúncias com paginação
    const denuncias = await Denuncia.find(filtros)
        .sort({ dataRegistro: -1 })
        .limit(limit)
        .skip((page - 1) * limit)
        .select('-ip -userAgent'); // Excluir dados sensíveis

    // Contar total de documentos
    const total = await Denuncia.countDocuments(filtros);

    res.status(200).json({
        success: true,
        data: denuncias,
        pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
        }
    });
});

/* ============================================
   OBTER DENÚNCIA ESPECÍFICA (ADMIN)
   ============================================ */

/**
 * @desc    Obter detalhes completos de uma denúncia
 * @route   GET /api/denuncias/:id
 * @access  Admin
 */
exports.obterDenuncia = asyncHandler(async (req, res) => {
    const denuncia = await Denuncia.findById(req.params.id);

    if (!denuncia) {
        return res.status(404).json({
            success: false,
            message: 'Denúncia não encontrada'
        });
    }

    res.status(200).json({
        success: true,
        data: denuncia
    });
});

/* ============================================
   ATUALIZAR STATUS DA DENÚNCIA
   ============================================ */

/**
 * @desc    Atualizar status de uma denúncia
 * @route   PUT /api/denuncias/:id/status
 * @access  Admin
 */
exports.atualizarStatus = asyncHandler(async (req, res) => {
    const { status, motivoAlteracao } = req.body;

    // Validar status
    const statusValidos = ['Pendente', 'Em Andamento', 'Resolvida', 'Arquivada'];
    if (!statusValidos.includes(status)) {
        return res.status(400).json({
            success: false,
            message: 'Status inválido'
        });
    }

    const denuncia = await Denuncia.findById(req.params.id);

    if (!denuncia) {
        return res.status(404).json({
            success: false,
            message: 'Denúncia não encontrada'
        });
    }

    // Atualizar status
    denuncia.status = status;
    denuncia.dataAtualizacao = new Date();

    // Adicionar ao histórico
    denuncia.historico.push({
        data: new Date(),
        statusAnterior: denuncia.status,
        statusNovo: status,
        motivo: motivoAlteracao,
        usuario: req.user ? req.user.id : 'Sistema'
    });

    await denuncia.save();

    // Enviar notificação se houver contato
    if (denuncia.contato) {
        await enviarNotificacao({
            tipo: 'atualizacao_status',
            protocolo: denuncia.protocolo,
            status,
            contato: denuncia.contato
        });
    }

    res.status(200).json({
        success: true,
        message: 'Status atualizado com sucesso',
        data: denuncia
    });
});

/* ============================================
   ADICIONAR OBSERVAÇÃO INTERNA
   ============================================ */

/**
 * @desc    Adicionar observação interna à denúncia
 * @route   POST /api/denuncias/:id/observacao
 * @access  Admin
 */
exports.adicionarObservacao = asyncHandler(async (req, res) => {
    const { observacao } = req.body;

    const denuncia = await Denuncia.findById(req.params.id);

    if (!denuncia) {
        return res.status(404).json({
            success: false,
            message: 'Denúncia não encontrada'
        });
    }

    denuncia.observacoesInternas.push({
        data: new Date(),
        texto: observacao,
        usuario: req.user ? req.user.id : 'Sistema'
    });

    await denuncia.save();

    res.status(200).json({
        success: true,
        message: 'Observação adicionada com sucesso',
        data: denuncia
    });
});

/* ============================================
   EXCLUIR DENÚNCIA (SOFT DELETE)
   ============================================ */

/**
 * @desc    Excluir denúncia (soft delete)
 * @route   DELETE /api/denuncias/:id
 * @access  Admin
 */
exports.excluirDenuncia = asyncHandler(async (req, res) => {
    const denuncia = await Denuncia.findById(req.params.id);

    if (!denuncia) {
        return res.status(404).json({
            success: false,
            message: 'Denúncia não encontrada'
        });
    }

    // Soft delete - apenas marcar como excluída
    denuncia.excluida = true;
    denuncia.dataExclusao = new Date();
    await denuncia.save();

    res.status(200).json({
        success: true,
        message: 'Denúncia excluída com sucesso'
    });
});

/* ============================================
   LISTAR CATEGORIAS
   ============================================ */

/**
 * @desc    Listar todas as categorias disponíveis
 * @route   GET /api/denuncias/categorias
 * @access  Público
 */
exports.listarCategorias = asyncHandler(async (req, res) => {
    const categorias = [
        { id: 'corrupcao', nome: 'Corrupção' },
        { id: 'desvio', nome: 'Desvio de Recursos' },
        { id: 'nepotismo', nome: 'Nepotismo' },
        { id: 'abuso', nome: 'Abuso de Poder' },
        { id: 'fraude', nome: 'Fraude em Licitação' },
        { id: 'servicos', nome: 'Má Prestação de Serviços' },
        { id: 'infraestrutura', nome: 'Problemas de Infraestrutura' },
        { id: 'outros', nome: 'Outros' }
    ];

    res.status(200).json({
        success: true,
        data: categorias
    });
});