// =================================================================
// SYNESIS APP JS - UNIFICADO (AUTH + DASHBOARD + EXPORT)
// =================================================================

// Variáveis de estado e constantes
const API_BASE_URL = window.location.origin; // Vercel deploy: usa a mesma origem
const STRIPE_CHECKOUT_URL = 'https://checkout.stripe.com/pay/'; // Stripe URL real
const TOAST_DURATION = 3000;

// Mapeamento de Experts (para nomes completos)
const EXPERT_NAMES = {
    'IAR': 'Intelligent Analysis & Research',
    'EED': 'Entrepreneurial Exploration & Design',
    'CFO': 'Chief Financial Officer',
    'MKTG': 'Marketing Strategy',
    'TEND': 'Trend Analysis',
    'COO': 'Chief Operating Officer',
    'MONITOR': 'Performance Monitor',
    'NEXUS': 'Neural Executive System'
};

// Função de Toast (simulação simples)
function toast(message, type = 'info') {
    console.log(`[TOAST - ${type.toUpperCase()}] ${message}`);
}

// ============================================
// 1. AUTENTICAÇÃO JWT (tRPC Wrapper)
// ============================================

/**
 * Wrapper para chamadas tRPC.
 * @param {string} procedure - Nome da procedure tRPC (ex: 'auth.login').
 * @param {object} input - Payload da requisição.
 */
async function trpcFetch(procedure, input = {}) {
    const token = localStorage.getItem('token');
    const headers = {
        'Content-Type': 'application/json',
    };
    
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/api/trpc/${procedure}`, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({ input: input })
        });

        const data = await response.json();

        if (!response.ok || data.error) {
            const errorMessage = data.error?.message || `Erro na procedure ${procedure}`;
            throw new Error(errorMessage);
        }

        // O tRPC retorna o resultado em data.result.data
        return data.result.data; 
    } catch (error) {
        toast(`Erro na requisição tRPC (${procedure}): ${error.message}`, 'error');
        throw error;
    }
}

async function handleAuth(isRegister) {
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const endpoint = isRegister ? '/register' : '/login';

    if (!email || !password) {
        toast('Email e senha são obrigatórios.', 'warning');
        return;
    }

    try {
        const data = await trpcFetch(isRegister ? 'auth.register' : 'auth.login', { email, password });
        
        if (data.token) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('userEmail', email);
            localStorage.setItem('tier', data.tier || 'consultant');
            toast(isRegister ? 'Registro bem-sucedido!' : 'Login bem-sucedido!', 'success');
            closeAuthModal();
            showDashboard();
        } else {
            toast(isRegister ? 'Registro falhou.' : 'Login falhou.', 'error');
        }
    } catch (error) {}
}

// ============================================
// 2. STRIPE CHECKOUT
// ============================================

async function createCheckout(amount, tier, expertCode = null) {
    const token = localStorage.getItem('token');
    if (!token) {
        toast('Faça login para continuar a compra.', 'warning');
        openAuthModal();
        return;
    }

    try {
        const body = { amount, tier, expert: expertCode };
        const data = await trpcFetch('stripe.createCheckout', body);

        if (data.sessionId) {
            toast('Redirecionando para o Stripe...', 'info');
            window.location.href = `${STRIPE_CHECKOUT_URL}${data.sessionId}`;
        } else {
            toast('Erro ao criar sessão de checkout.', 'error');
        }
    } catch (error) {}
}

// ============================================
// 3. DASHBOARD E LÓGICA DE TIER
// ============================================

function getMockAnalyses(tier) {
    const EXPERTS = ['IAR', 'EED', 'CFO', 'MKTG', 'TEND', 'COO', 'MONITOR', 'NEXUS'];
    const MOCK_ANALYSES = EXPERTS.map(expertCode => {
        const isFull = tier === 'partner' || ['IAR', 'EED', 'NEXUS'].includes(expertCode);
        const score = Math.floor(Math.random() * 40) + 60;
        const risco = ['baixo', 'médio', 'alto'][Math.floor(Math.random() * 3)];
        const content = `Análise completa do expert ${expertCode}. Este é o conteúdo detalhado e aprofundado gerado pela IA.`;
        const recomendacoes = ['Recomendação 1', 'Recomendação 2', 'Recomendação 3'];

        return {
            expertCode,
            expertName: EXPERT_NAMES[expertCode],
            score,
            risco,
            analise: isFull ? content : content.substring(0, 100) + '...',
            recomendacoes: isFull ? recomendacoes : ['Faça upgrade para ver as recomendações completas.'],
            isFull: isFull
        };
    });
    return MOCK_ANALYSES;
}

async function showDashboard() {
    const token = localStorage.getItem('token');
    
    if (!token) {
        toast('Sessão expirada. Faça login novamente.', 'warning');
        openAuthModal();
        return;
    }

    try {
        // Chamada tRPC para obter dados do usuário e orquestração (simulada)
        const data = await trpcFetch('orchestration.orchestrate', { briefingId: 1 }); // Usando orchestrate para obter os dados do dashboard
        document.getElementById('home-view').style.display = 'none';
        document.getElementById('dashboard-view').style.display = 'block';
        renderDashboard(data);
        toast(`Bem-vindo ao Dashboard! Seu plano é: ${data.plan.toUpperCase()}`, 'success');
    } catch (error) {
        localStorage.removeItem('token');
        localStorage.removeItem('tier');
        document.getElementById('home-view').style.display = 'block';
        document.getElementById('dashboard-view').style.display = 'none';
        openAuthModal();
    }
}

function renderDashboard(data) {
    document.getElementById('user-name').textContent = data.name;
    const userPlanEl = document.getElementById('user-plan');
    userPlanEl.textContent = data.plan.toUpperCase();
    userPlanEl.className = data.plan === 'partner' ? 'score-green' : 'score-orange';

    const nexusScore = data.nexusScore;
    const nexusColor = nexusScore >= 75 ? 'green' : nexusScore >= 50 ? 'orange' : 'red';
    const nexusInterpretation = nexusColor === 'green' ? 'Alta Confiança' : nexusColor === 'orange' ? 'Confiança Moderada' : 'Baixa Confiança';

    const nexusScoreEl = document.getElementById('nexus-score');
    nexusScoreEl.textContent = nexusScore;
    nexusScoreEl.style.color = `var(--color-${nexusColor})`;
    document.getElementById('nexus-interpretation').textContent = nexusInterpretation;

    const gridEl = document.getElementById('experts-grid');
    gridEl.innerHTML = '';

    data.experts.forEach(expert => {
        const scoreClass = expert.score >= 75 ? 'score-green' : expert.score >= 50 ? 'score-orange' : 'score-red';
        const card = document.createElement('div');
        card.className = `expert-card ${expert.isFull ? '' : 'teaser'}`;
        card.setAttribute('data-expert', expert.expertCode);

        let contentHTML = '';
        if (expert.isFull) {
            contentHTML = `
                <div class="expert-content">
                    <p>${expert.analise}</p>
                    <h4>Recomendações:</h4>
                    <ul>
                        ${expert.recomendacoes.map(rec => `<li>${rec}</li>`).join('')}
                    </ul>
                </div>
            `;
        } else {
            contentHTML = `
                <div class="expert-content">
                    <p>${expert.analise}</p>
                </div>
                <div class="upsell-overlay">
                    <h3>Acesso Restrito</h3>
                    <p>Faça upgrade para Partner ou compre esta análise por R$50.</p>
                    <button class="cta-upsell" data-expert="${expert.expertCode}">Desbloquear (R$50)</button>
                </div>
            `;
        }

        card.innerHTML = `
            <div class="expert-header">
                <h3>${expert.expertName} (${expert.expertCode})</h3>
                <span class="expert-score ${scoreClass}">${expert.score}</span>
            </div>
            <div class="expert-risk">Risco: ${expert.risco.toUpperCase()}</div>
            ${contentHTML}
        `;
        gridEl.appendChild(card);
    });
    
    document.querySelectorAll('.cta-upsell').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const expertCode = e.target.getAttribute('data-expert');
            createCheckout(50, 'upsell', expertCode);
        });
    });
}

// ============================================
// 4. GERAÇÃO DE RELATÓRIOS (NOVO)
// ============================================

function generatePDFMock(briefingId) {
    // Simulação de importação do mock de dados
    const MOCK_BRIEFING = { id: 1, content: 'Briefing de teste', tier: 'PARTNER', status: 'completed', nexusScore: 85 };
    const MOCK_ANALYSES = getMockAnalyses('partner');

    let content = `# Relatório Estratégico Synesis - ID ${briefingId}\n\n`;
    content += `## Visão Geral\n`;
    content += `| Campo | Valor |\n| :--- | :--- |\n`;
    content += `| Demanda | ${MOCK_BRIEFING.content} |\n`;
    content += `| Plano | ${MOCK_BRIEFING.tier} |\n`;
    content += `| Status | ${MOCK_BRIEFING.status} |\n`;
    content += `| **NEXUS Score** | **${MOCK_BRIEFING.nexusScore}** |\n\n`;
    content += `## Análises Detalhadas dos Experts\n`;

    MOCK_ANALYSES.forEach(analysis => {
        content += `### ${analysis.expertName} (${analysis.expertCode})\n`;
        content += `**Score:** ${analysis.score}/100\n`;
        content += `**Risco:** ${analysis.risco.toUpperCase()}\n\n`;
        content += `**Análise:**\n${analysis.analise}\n\n`;
        content += `**Recomendações:**\n`;
        analysis.recomendacoes.forEach(rec => {
            content += `- ${rec}\n`;
        });
        content += `\n---\n\n`;
    });
    return content;
}

function generateCSVMock(briefingId) {
    const MOCK_ANALYSES = getMockAnalyses('partner');
    let csv = 'Expert,Score,Risco,Analise\n';
    MOCK_ANALYSES.forEach(analysis => {
        const row = [
            analysis.expertCode,
            analysis.score,
            analysis.risco,
            `"${analysis.analise.replace(/"/g, '""')}"`
        ].join(',');
        csv += row + '\n';
    });
    return csv;
}

function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

async function handleExport() {
    const format = document.getElementById('export-format').value;
    const briefingId = 1; // ID mockado
    toast(`Gerando relatório em formato ${format}...`, 'info');

    try {
        // Chamada tRPC para gerar o relatório
        const data = await trpcFetch('orchestration.generateReport', { briefingId, format });
        
        let content, filename, mimeType;

        if (format === 'PDF') {
            content = data.reportContent;
            filename = `synesis_report_${briefingId}.pdf`;
            mimeType = 'application/pdf';
        } else if (format === 'CSV') {
            content = data.reportContent;
            filename = `synesis_report_${briefingId}.csv`;
            mimeType = 'text/csv';
        } else {
            toast('Formato não suportado para download direto.', 'warning');
            return;
        }

        downloadFile(content, filename, mimeType);
        toast('Download iniciado!', 'success');

    } catch (error) {
        toast('Erro ao gerar relatório.', 'error');
    }
}

// ============================================
// 5. MODAL E EVENT LISTENERS
// ============================================

function openAuthModal(isRegister = false) {
    const modal = document.getElementById('auth-modal-overlay');
    const title = document.getElementById('auth-modal-title');
    const submitBtn = document.getElementById('auth-submit-btn');
    const toggleLink = document.getElementById('auth-toggle-link');
    
    if (isRegister) {
        title.textContent = 'Registro';
        submitBtn.textContent = 'Registrar';
        submitBtn.onclick = () => handleAuth(true);
        toggleLink.textContent = 'Já tem conta? Faça Login';
        toggleLink.onclick = () => openAuthModal(false);
    } else {
        title.textContent = 'Login';
        submitBtn.textContent = 'Entrar';
        submitBtn.onclick = () => handleAuth(false);
        toggleLink.textContent = 'Não tem conta? Registre-se';
        toggleLink.onclick = () => openAuthModal(true);
    }
    modal.style.display = 'flex';
}

function closeAuthModal() {
    document.getElementById('auth-modal-overlay').style.display = 'none';
}

// ============================================
// 6. INICIALIZAÇÃO
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.cta-consultant').forEach(btn => {
        btn.addEventListener('click', () => createCheckout(549, 'consultant'));
    });
    
    document.querySelectorAll('.cta-partner').forEach(btn => {
        btn.addEventListener('click', () => createCheckout(1890, 'partner'));
    });
    
    document.getElementById('login-btn')?.addEventListener('click', () => {
        if (localStorage.getItem('token')) {
            showDashboard();
        } else {
            openAuthModal(false);
        }
    });
    
    document.getElementById('logout-btn')?.addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('tier');
        toast('Logout realizado.', 'info');
        document.getElementById('home-view').style.display = 'block';
        document.getElementById('dashboard-view').style.display = 'none';
    });
    
    // Listener para Exportar (agora chama handleExport)
    document.getElementById('export-btn')?.addEventListener('click', handleExport);
    
    if (localStorage.getItem('token')) {
        showDashboard();
    } else {
        document.getElementById('home-view').style.display = 'block';
        document.getElementById('dashboard-view').style.display = 'none';
    }
});
