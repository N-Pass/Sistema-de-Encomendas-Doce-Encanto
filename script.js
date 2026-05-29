// Chave usada para salvar os pedidos no navegador
const STORAGE_KEY = 'doceEncanto_pedidos';

let orders = [];

// Carregar pedidos ao iniciar
document.addEventListener('DOMContentLoaded', () => {
    loadOrders();

    // Define a data mínima do campo como hoje
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('date').setAttribute('min', today);
});

// Navegação simples entre as seções
function router(viewName) {
    document.querySelectorAll('.view-section').forEach((section) => {
        section.classList.remove('active');
    });

    document.querySelectorAll('.nav-links button').forEach((button) => {
        button.classList.remove('active');
    });

    document.getElementById(`view-${viewName}`).classList.add('active');

    const btn = document.getElementById(`btn-${viewName}`);
    if (btn) {
        btn.classList.add('active');
    }

    if (viewName === 'admin') {
        renderAdmin();
    }
}

// Carrega pedidos do localStorage
function loadOrders() {
    const storedData = localStorage.getItem(STORAGE_KEY);

    if (storedData) {
        try {
            orders = JSON.parse(storedData);
        } catch (error) {
            console.error('Erro ao carregar pedidos:', error);
            orders = [];
        }
    }
}

// Salva pedidos no localStorage
function saveOrders() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

// Gera ID único no formato PED-0001
function generateId() {
    const nextNumber = orders.length + 1;
    const paddedNumber = String(nextNumber).padStart(4, '0');

    return `PED-${paddedNumber}`;
}

// Envio do formulário
function handleSubmit(event) {
    event.preventDefault();

    const name = document.getElementById('name').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const email = document.getElementById('email').value.trim();
    const product = document.getElementById('product').value;
    const quantity = Number(document.getElementById('quantity').value);
    const date = document.getElementById('date').value;
    const deliveryType = document.querySelector('input[name="deliveryType"]:checked').value;
    const customization = document.getElementById('customization').value.trim();
    const obs = document.getElementById('obs').value.trim();

    const errorMsg = document.getElementById('form-error');
    errorMsg.style.display = 'none';
    errorMsg.textContent = '';

    if (!name || !phone || !product || !date) {
        showFormError('Preencha todos os campos obrigatórios antes de enviar.');
        return;
    }

    if (quantity <= 0 || Number.isNaN(quantity)) {
        showFormError('A quantidade deve ser maior que zero.');
        return;
    }

    const selectedDate = new Date(`${date}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
        showFormError('A data desejada não pode ser anterior a hoje.');
        return;
    }

    // Regra de negócio: bolos personalizados exigem prazo mínimo de 48 horas
    if (isPersonalizedCake(product, customization)) {
        const minDateForPersonalizedCake = new Date(today);
        minDateForPersonalizedCake.setDate(minDateForPersonalizedCake.getDate() + 2);

        if (selectedDate < minDateForPersonalizedCake) {
            showFormError('Bolos personalizados exigem prazo mínimo de 48 horas.');
            return;
        }
    }

    const newOrder = {
        id: generateId(),
        name,
        phone,
        email,
        product,
        quantity,
        date,
        deliveryType,
        customization,
        obs,
        status: 'Recebido',
        createdAt: new Date().toISOString()
    };

    orders.push(newOrder);
    saveOrders();

    showToast(`Encomenda enviada! Seu ID é: ${newOrder.id}`);

    document.getElementById('orderForm').reset();

    // Reaplica valor padrão após reset
    document.getElementById('quantity').value = 1;
}

// Exibe mensagem de erro no formulário
function showFormError(message) {
    const errorMsg = document.getElementById('form-error');

    errorMsg.textContent = message;
    errorMsg.style.display = 'block';
}

// Verifica se a encomenda é um bolo personalizado
function isPersonalizedCake(product, customization) {
    return product.toLowerCase().includes('bolo') && customization.length > 0;
}

// Renderiza painel administrativo
function renderAdmin() {
    const container = document.getElementById('orders-container');
    container.innerHTML = '';

    if (orders.length === 0) {
        container.innerHTML = '<div class="empty-state">Nenhum pedido recebido até o momento.</div>';
        return;
    }

    const sortedOrders = [...orders].reverse();

    sortedOrders.forEach((order) => {
        const card = document.createElement('div');
        card.className = 'order-card';

        const statusClass = getStatusClass(order.status);

        card.innerHTML = `
            <span class="order-id">${escapeHTML(order.id)}</span>
            <span class="status-badge ${statusClass}">${escapeHTML(order.status)}</span>

            <div class="order-details">
                <p><strong>Cliente:</strong> ${escapeHTML(order.name)}</p>
                <p><strong>Produto:</strong> ${escapeHTML(order.product)} (x${Number(order.quantity)})</p>
                <p><strong>Data:</strong> ${formatDate(order.date)} | <strong>${escapeHTML(order.deliveryType)}</strong></p>
                <p><strong>Contato:</strong> ${escapeHTML(order.phone)}</p>
                ${order.email ? `<p><strong>E-mail:</strong> ${escapeHTML(order.email)}</p>` : ''}
                ${order.customization ? `<p><strong>Personalização:</strong> <em>"${escapeHTML(order.customization)}"</em></p>` : ''}
                ${order.obs ? `<p><small><strong>Obs:</strong> ${escapeHTML(order.obs)}</small></p>` : ''}
            </div>

            <div class="status-control">
                <label>Alterar Status:</label>
                <select class="status-select" onchange="updateStatus('${escapeHTML(order.id)}', this.value)">
                    <option value="Recebido" ${order.status === 'Recebido' ? 'selected' : ''}>Recebido</option>
                    <option value="Em análise" ${order.status === 'Em análise' ? 'selected' : ''}>Em análise</option>
                    <option value="Confirmado" ${order.status === 'Confirmado' ? 'selected' : ''}>Confirmado</option>
                    <option value="Em produção" ${order.status === 'Em produção' ? 'selected' : ''}>Em produção</option>
                    <option value="Finalizado" ${order.status === 'Finalizado' ? 'selected' : ''}>Finalizado</option>
                </select>
            </div>
        `;

        container.appendChild(card);
    });
}

// Mapa fixo de classes de status
function getStatusClass(status) {
    const statusMap = {
        'Recebido': 'status-recebido',
        'Em análise': 'status-analise',
        'Confirmado': 'status-confirmado',
        'Em produção': 'status-producao',
        'Finalizado': 'status-finalizado'
    };

    return statusMap[status] || 'status-recebido';
}

// Atualiza o status do pedido
function updateStatus(id, newStatus) {
    const orderIndex = orders.findIndex((order) => order.id === id);

    if (orderIndex !== -1) {
        orders[orderIndex].status = newStatus;
        saveOrders();
        showToast(`Status do pedido ${id} atualizado para ${newStatus}`);
        renderAdmin();
    }
}

// Limpa todos os pedidos demonstrativos
function clearAllOrders() {
    const confirmed = confirm('Tem certeza que deseja apagar TODOS os pedidos? Esta ação não pode ser desfeita.');

    if (confirmed) {
        orders = [];
        saveOrders();
        renderAdmin();
        showToast('Todos os pedidos foram limpos.');
    }
}

// Exibe notificação visual
function showToast(message) {
    const toast = document.getElementById('toast');

    toast.textContent = message;
    toast.className = 'show';

    setTimeout(() => {
        toast.className = toast.className.replace('show', '');
    }, 3000);
}

// Formata data para pt-BR
function formatDate(dateString) {
    const options = {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    };

    return new Date(`${dateString}T00:00:00`).toLocaleDateString('pt-BR', options);
}

// Escapa HTML digitado pelo usuário antes de renderizar no painel
function escapeHTML(value) {
    return String(value || '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}
