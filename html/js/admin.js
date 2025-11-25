// Toggle mostrar/ocultar senha
function togglePassword() {
    const senhaInput = document.getElementById('senha');
    const toggle = document.querySelector('.password-toggle');
    
    if (senhaInput.type === 'password') {
        senhaInput.type = 'text';
        toggle.textContent = '🙈';
    } else {
        senhaInput.type = 'password';
        toggle.textContent = '👁️';
    }
}

// Função esqueceu senha
function esqueceuSenha(event) {
    event.preventDefault();
    showAlert('Entre em contato com o administrador do sistema para recuperar sua senha.', 'info');
}

// Exibir alertas
function showAlert(message, type) {
    const alertBox = document.getElementById('alertBox');
    alertBox.className = `alert alert-${type} show`;
    alertBox.innerHTML = `<strong>${type === 'danger' ? '❌ Erro!' : 'ℹ️ Informação'}</strong><br>${message}`;
}

// Verificar se há credenciais salvas
window.addEventListener('DOMContentLoaded', () => {
    const usuarioSalvo = localStorage.getItem('adminUsuario');
    if (usuarioSalvo) {
        document.getElementById('usuario').value = usuarioSalvo;
        document.getElementById('lembrar').checked = true;
    }
});

// Processar formulário de login
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const usuario = document.getElementById('usuario').value;
    const senha = document.getElementById('senha').value;
    const lembrar = document.getElementById('lembrar').checked;
    const btnLogin = document.getElementById('btnLogin');
    const loading = document.getElementById('loading');

    // Validação básica
    if (!usuario || !senha) {
        showAlert('Por favor, preencha todos os campos.', 'danger');
        return;
    }

    // Mostrar loading
    btnLogin.style.display = 'none';
    loading.classList.add('show');

    // Simular autenticação (em produção, fazer requisição para API)
    setTimeout(() => {
        // Credenciais de exemplo - EM PRODUÇÃO, SUBSTITUIR POR AUTENTICAÇÃO REAL
        if (usuario === 'admin' && senha === 'admin123') {
            // Salvar usuário se marcou "lembrar-me"
            if (lembrar) {
                localStorage.setItem('adminUsuario', usuario);
            } else {
                localStorage.removeItem('adminUsuario');
            }

            // Salvar token de sessão (simulado)
            sessionStorage.setItem('adminToken', 'token_exemplo_' + Date.now());
            sessionStorage.setItem('adminNome', 'Administrador');

            // Redirecionar para painel administrativo
            showAlert('Login realizado com sucesso! Redirecionando...', 'info');
            setTimeout(() => {
                window.location.href = 'admin-dashboard.html';
            }, 1000);
        } else {
            // Erro de autenticação
            showAlert('Usuário ou senha incorretos. Tente novamente.', 'danger');
            btnLogin.style.display = 'block';
            loading.classList.remove('show');
            
            // Limpar senha
            document.getElementById('senha').value = '';
            document.getElementById('senha').focus();
        }
    }, 1500);
});

// Adicionar animação ao focar nos inputs
document.querySelectorAll('input').forEach(input => {
    input.addEventListener('focus', function() {
        this.parentElement.style.transform = 'scale(1.02)';
    });
    
    input.addEventListener('blur', function() {
        this.parentElement.style.transform = 'scale(1)';
    });
});