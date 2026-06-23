class Produto {
  constructor(id, nome, unidade, preco, categoria, img, ativo = true) {
    this.id = id;
    this.nome = nome;
    this.unidade = unidade;
    this.preco = preco;
    this.categoria = categoria;
    this.img = img;
    this.ativo = ativo;
  }

  formatarPreco() {
    const [main, cents] = this.preco.toFixed(2).split('.');
    return { main, cents };
  }

  alternarStatus() {
    this.ativo = !this.ativo;
  }

  renderCard(colorClass = '') {
    const { main, cents } = this.formatarPreco();
    return `
      <div class="product-card" onclick="app.modal.abrir(${this.id})">
        <img class="product-img" src="${this.img}" alt="${this.nome}"
          onerror="this.src='https://via.placeholder.com/120x120/f5f5f5/888?text=${this.nome}'">
        <div class="product-info">
          <div class="product-name">${this.nome}<br>${this.unidade}</div>
          <div class="price-tag ${colorClass}">
            <span class="price-currency">R$</span>
            <span class="price-main">${main}</span>
            <div>
              <div class="price-cents">,${cents}</div>
              <div class="price-unit">${this.unidade.toLowerCase()}</div>
            </div>
          </div>
        </div>
      </div>`;
  }
}

class Usuario {
  constructor(id, nome, email, telefone, perfil, ativo = true) {
    this.id = id;
    this.nome = nome;
    this.email = email;
    this.telefone = telefone;
    this.perfil = perfil;
    this.ativo = ativo;
  }

  alternarStatus() {
    this.ativo = !this.ativo;
  }
}

class Cupom {
  constructor(codigo, desconto, descricao) {
    this.codigo = codigo;
    this.desconto = desconto;
    this.descricao = descricao;
  }

  calcularDesconto(subtotal, frete) {
    if (this.codigo === 'FRETE0') {
      return { desconto: frete, novoFrete: 0 };
    }
    return { desconto: subtotal * (this.desconto / 100), novoFrete: frete };
  }
}

class Rota {
  constructor(id, bairro, km, frete, tempo) {
    this.id = id;
    this.bairro = bairro;
    this.km = km;
    this.frete = frete;
    this.tempo = tempo;
  }
}

class ItemCarrinho {
  constructor(produto) {
    this.produto = produto;
    this.quantidade = 1;
  }

  get subtotal() {
    return this.produto.preco * this.quantidade;
  }

  incrementar() { this.quantidade++; }
  decrementar() { this.quantidade--; }
  estaVazio() { return this.quantidade <= 0; }
}

class Carrinho {
  constructor(toast) {
    this.itens = [];
    this.cupomAplicado = null;
    this.toast = toast;
  }

  adicionarProduto(produto) {
    const existente = this.itens.find(i => i.produto.id === produto.id);
    if (existente) {
      existente.incrementar();
    } else {
      this.itens.push(new ItemCarrinho(produto));
    }
    this.atualizarBadge();
  }

  alterarQuantidade(idProduto, delta) {
    const item = this.itens.find(i => i.produto.id === idProduto);
    if (!item) return;
    delta > 0 ? item.incrementar() : item.decrementar();
    if (item.estaVazio()) this.removerItem(idProduto);
    this.atualizarBadge();
    this.renderizar();
  }

  removerItem(idProduto) {
    this.itens = this.itens.filter(i => i.produto.id !== idProduto);
    this.atualizarBadge();
    this.renderizar();
    this.toast.exibir('Item removido do carrinho');
  }

  aplicarCupom() {
    const codigo = document.getElementById('couponInput').value.trim().toUpperCase();
    const msgEl = document.getElementById('couponMsg');
    const cupom = app.catalog.buscarCupom(codigo);

    if (cupom) {
      this.cupomAplicado = cupom;
      msgEl.textContent = `Cupom "${codigo}" aplicado! ${cupom.descricao}`;
      msgEl.className = 'coupon-msg ok';
    } else {
      msgEl.textContent = 'Cupom inválido ou expirado';
      msgEl.className = 'coupon-msg err';
      this.cupomAplicado = null;
    }
    this.atualizarTotais();
  }

  atualizarTotais() {
    const sub = this.itens.reduce((acc, i) => acc + i.subtotal, 0);
    let frete = sub > 0 ? 9.90 : 0;
    let desconto = 0;

    if (this.cupomAplicado) {
      const resultado = this.cupomAplicado.calcularDesconto(sub, frete);
      desconto = resultado.desconto;
      frete = resultado.novoFrete;
    }

    const total = sub - desconto + frete;
    document.getElementById('subtotal').textContent = `R$ ${sub.toFixed(2).replace('.', ',')}`;
    document.getElementById('discountRow').textContent = `-R$ ${desconto.toFixed(2).replace('.', ',')}`;
    document.getElementById('freightRow').textContent = `R$ ${frete.toFixed(2).replace('.', ',')}`;
    document.getElementById('cartTotal').textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;
  }

  finalizar() {
    if (this.itens.length === 0) {
      this.toast.exibir('Adicione produtos ao carrinho!');
      return;
    }
    this.itens = [];
    this.cupomAplicado = null;
    this.atualizarBadge();
    this.toast.exibir('Pedido realizado com sucesso!');
    this.renderizar();
  }

  atualizarBadge() {
    const total = this.itens.reduce((acc, i) => acc + i.quantidade, 0);
    document.getElementById('cartBadge').textContent = total;
  }

  renderizar() {
    const container = document.getElementById('cartItems');
    if (this.itens.length === 0) {
      container.innerHTML = `
        <div style="text-align:center;padding:40px;color:#aaa;">
          <div style="font-size:3rem">🛒</div>
          <p style="margin-top:12px;font-size:1rem">Seu carrinho está vazio.<br>
          <a href="#" onclick="app.navigate('home')" style="color:var(--roxo);font-weight:700">Ver promoções</a></p>
        </div>`;
      this.atualizarTotais();
      return;
    }

    container.innerHTML = this.itens.map(item => {
      const { main, cents } = item.produto.formatarPreco();
      return `
        <div class="cart-item">
          <img src="${item.produto.img}" alt="${item.produto.nome}"
            onerror="this.src='https://via.placeholder.com/70'">
          <div class="cart-item-info">
            <div class="cart-item-name">${item.produto.nome} (${item.produto.unidade})</div>
            <div class="cart-item-price">R$ ${main},${cents} / ${item.produto.unidade}</div>
          </div>
          <div class="qty-control">
            <button class="qty-btn" onclick="app.carrinho.alterarQuantidade(${item.produto.id}, -1)">−</button>
            <span class="qty-num">${item.quantidade}</span>
            <button class="qty-btn" onclick="app.carrinho.alterarQuantidade(${item.produto.id}, +1)">+</button>
          </div>
          <button class="btn-remove" onclick="app.carrinho.removerItem(${item.produto.id})" title="Remover">🗑️</button>
        </div>`;
    }).join('');

    this.atualizarTotais();
  }
}

class Catalogo {
  constructor() {
    const IMG = 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Corn_on_the_cob.jpg/320px-Corn_on_the_cob.jpg';

    this.produtos = [
      new Produto(1, 'Milho', 'KG', 10.99, 'Hortifruti', IMG),
      new Produto(2, 'Cenoura', 'KG', 4.49, 'Hortifruti', IMG),
      new Produto(3, 'Batata', 'KG', 6.99, 'Hortifruti', IMG),
      new Produto(4, 'Tomate', 'KG', 8.49, 'Hortifruti', IMG),
      new Produto(5, 'Cebola', 'KG', 5.29, 'Hortifruti', IMG),
      new Produto(6, 'Alho', 'KG', 18.99, 'Hortifruti', IMG),
      new Produto(7, 'Arroz', 'KG', 5.99, 'Grãos', IMG),
      new Produto(8, 'Feijão', 'KG', 7.49, 'Grãos', IMG),
      new Produto(9, 'Maçã', 'KG', 9.99, 'Hortifruti', IMG),
      new Produto(10, 'Banana', 'KG', 3.49, 'Hortifruti', IMG),
    ];

    this.cupons = [
      new Cupom('MILHO10', 10, '10% off em todos os produtos'),
      new Cupom('FRETE0', 100, 'Frete grátis (desconto no frete)'),
      new Cupom('PROMO15', 15, '15% de desconto na compra'),
    ];

    this._nextId = 11;
  }

  listarAtivos(filtro = '') {
    return this.produtos.filter(p =>
      p.ativo && (!filtro || p.nome.toLowerCase().includes(filtro.toLowerCase()))
    );
  }

  buscarPorId(id) {
    return this.produtos.find(p => p.id === id);
  }

  buscarCupom(codigo) {
    return this.cupons.find(c => c.codigo === codigo) || null;
  }

  adicionarProduto(nome, preco, unidade, categoria) {
    const IMG = 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Corn_on_the_cob.jpg/320px-Corn_on_the_cob.jpg';
    this.produtos.push(new Produto(this._nextId++, nome, unidade, preco, categoria, IMG));
  }

  removerProduto(id) {
    this.produtos = this.produtos.filter(p => p.id !== id);
  }

  adicionarCupom(codigo, desconto, descricao) {
    this.cupons.push(new Cupom(codigo, desconto, descricao));
  }

  removerCupom(codigo) {
    this.cupons = this.cupons.filter(c => c.codigo !== codigo);
  }

  buscar(filtro) {
    this.renderizarHome(filtro);
  }

  renderizarHome(filtro = '') {
    const lista = this.listarAtivos(filtro);
    const featured = document.getElementById('featuredGrid');
    const grid = document.getElementById('productsGrid');
    featured.innerHTML = lista.slice(0, 6).map(p => p.renderCard('vermelho')).join('');
    grid.innerHTML = lista.map(p => p.renderCard('')).join('');
  }
}

class GerenciadorUsuarios {
  constructor() {
    this.usuarios = [
      new Usuario(1, 'Pedro Henrique', 'pedro@email.com', '(11) 99999-0001', 'Admin'),
      new Usuario(2, 'Maria Silva', 'maria@email.com', '(11) 98888-0002', 'Cliente'),
    ];
    this._nextId = 3;
  }

  adicionar(nome, email, telefone, perfil) {
    this.usuarios.push(new Usuario(this._nextId++, nome, email, telefone, perfil));
  }

  remover(id) {
    this.usuarios = this.usuarios.filter(u => u.id !== id);
  }

  alternarStatus(id) {
    const u = this.usuarios.find(u => u.id === id);
    if (u) u.alternarStatus();
  }

  renderizarTabela() {
    document.getElementById('usuariosTable').innerHTML = this.usuarios.map(u => `
      <tr>
        <td>${u.id}</td>
        <td><strong>${u.nome}</strong></td>
        <td>${u.email}</td>
        <td>${u.telefone}</td>
        <td>${u.perfil}</td>
        <td><span class="badge-status ${u.ativo ? 'ativo' : 'inativo'}">${u.ativo ? 'Ativo' : 'Inativo'}</span></td>
        <td>
          <button class="btn-edit" onclick="app.admin.toggleUsuario(${u.id})">${u.ativo ? 'Desativar' : 'Ativar'}</button>
          <button class="btn-del"  onclick="app.admin.excluirUsuario(${u.id})">Excluir</button>
        </td>
      </tr>`).join('');
  }
}

class GerenciadorRotas {
  constructor() {
    this.rotas = [
      new Rota(1, 'Centro', 2.5, 5.90, '20-30 min'),
      new Rota(2, 'Vila Madalena', 6.8, 9.90, '35-50 min'),
      new Rota(3, 'Mooca', 8.2, 12.90, '40-60 min'),
    ];
    this._nextId = 4;
  }

  adicionar(bairro, km, frete, tempo) {
    this.rotas.push(new Rota(this._nextId++, bairro, km, frete, tempo || '—'));
  }

  remover(id) {
    this.rotas = this.rotas.filter(r => r.id !== id);
  }

  renderizarTabela() {
    document.getElementById('rotasTable').innerHTML = this.rotas.map(r => `
      <tr>
        <td>${r.id}</td>
        <td><strong>${r.bairro}</strong></td>
        <td>${r.km.toFixed(1)} km</td>
        <td>R$ ${r.frete.toFixed(2).replace('.', ',')}</td>
        <td>${r.tempo}</td>
        <td><button class="btn-del" onclick="app.admin.excluirRota(${r.id})">Excluir</button></td>
      </tr>`).join('');
  }
}

class Toast {
  constructor() {
    this.el = document.getElementById('toast');
  }

  exibir(mensagem) {
    this.el.textContent = mensagem;
    this.el.classList.add('show');
    setTimeout(() => this.el.classList.remove('show'), 2800);
  }
}

class Modal {
  constructor(catalogo, carrinho, toast) {
    this.catalogo = catalogo;
    this.carrinho = carrinho;
    this.toast = toast;
    this.produtoAtual = null;
    this.el = document.getElementById('productModal');
  }

  abrir(idProduto) {
    const p = this.catalogo.buscarPorId(idProduto);
    if (!p) return;
    this.produtoAtual = p;

    const { main, cents } = p.formatarPreco();
    const km = (p.id * 1.3 + 2).toFixed(1);

    document.getElementById('modal-img').src = p.img;
    document.getElementById('modal-name').textContent = p.nome;
    document.getElementById('modal-unit').textContent = `Vendido por ${p.unidade}`;
    document.getElementById('modal-value').textContent = main;
    document.getElementById('modal-cents').textContent = `,${cents}`;
    document.getElementById('modal-km').textContent = `📍 Disponível em lojas a ${km}km de você`;

    this.el.classList.add('open');
  }

  fechar() {
    this.el.classList.remove('open');
    this.produtoAtual = null;
  }

  adicionarAoCarrinho() {
    if (!this.produtoAtual) return;
    this.carrinho.adicionarProduto(this.produtoAtual);
    this.toast.exibir(`${this.produtoAtual.nome} adicionado ao carrinho!`);
    this.fechar();
  }
}

class Auth {
  constructor(gerenciadorUsuarios, toast, navigate) {
    this.gerenciadorUsuarios = gerenciadorUsuarios;
    this.toast = toast;
    this.navigate = navigate;
  }

  login() {
    const usuario = document.getElementById('loginUser').value.trim();
    const senha = document.getElementById('loginPass').value.trim();
    if (!usuario || !senha) { this.toast.exibir('Preencha todos os campos!'); return; }
    this.toast.exibir(`Bem-vindo, ${usuario}!`);
    this.navigate('home');
  }

  registrar() {
    const email = document.getElementById('regEmail').value.trim();
    const usuario = document.getElementById('regUser').value.trim();
    const senha = document.getElementById('regPass').value.trim();
    const telefone = document.getElementById('regPhone').value.trim();
    if (!email || !usuario || !senha || !telefone) {
      this.toast.exibir('Preencha todos os campos!'); return;
    }
    this.gerenciadorUsuarios.adicionar(usuario, email, telefone, 'Cliente');
    this.toast.exibir('Cadastro realizado! Faça login.');
    this.navigate('login');
  }

  mascaraTelefone(input) {
    let v = input.value.replace(/\D/g, '').slice(0, 11);
    if (v.length > 6) v = `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}`;
    else if (v.length > 2) v = `(${v.slice(0, 2)}) ${v.slice(2)}`;
    else if (v.length > 0) v = `(${v}`;
    input.value = v;
  }
}

class PainelAdmin {
  constructor(catalogo, gerenciadorUsuarios, gerenciadorRotas, toast) {
    this.catalogo = catalogo;
    this.gerenciadorUsuarios = gerenciadorUsuarios;
    this.gerenciadorRotas = gerenciadorRotas;
    this.toast = toast;
  }

  trocarAba(aba, evento) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    evento.target.classList.add('active');
    document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
    document.getElementById('tab-' + aba).classList.add('active');
  }

  adicionarProduto() {
    const nome = document.getElementById('p-nome').value.trim();
    const preco = parseFloat(document.getElementById('p-preco').value);
    const unid = document.getElementById('p-unidade').value;
    const cat = document.getElementById('p-cat').value;
    if (!nome || isNaN(preco)) { this.toast.exibir('Preencha nome e preço!'); return; }
    this.catalogo.adicionarProduto(nome, preco, unid, cat);
    document.getElementById('p-nome').value = '';
    document.getElementById('p-preco').value = '';
    this.renderizarProdutos();
    this.toast.exibir('Produto adicionado!');
  }

  toggleProduto(id) {
    const p = this.catalogo.buscarPorId(id);
    if (p) p.alternarStatus();
    this.renderizarProdutos();
    this.toast.exibir(`Produto ${p.ativo ? 'ativado' : 'desativado'}.`);
  }

  excluirProduto(id) {
    this.catalogo.removerProduto(id);
    this.renderizarProdutos();
    this.toast.exibir('Produto excluído');
  }

  renderizarProdutos() {
    document.getElementById('produtosTable').innerHTML = this.catalogo.produtos.map(p => `
      <tr>
        <td>${p.id}</td>
        <td><strong>${p.nome}</strong></td>
        <td>R$ ${p.preco.toFixed(2).replace('.', ',')}</td>
        <td>${p.unidade}</td>
        <td>${p.categoria}</td>
        <td><span class="badge-status ${p.ativo ? 'ativo' : 'inativo'}">${p.ativo ? 'Ativo' : 'Inativo'}</span></td>
        <td>
          <button class="btn-edit" onclick="app.admin.toggleProduto(${p.id})">${p.ativo ? 'Desativar' : 'Ativar'}</button>
          <button class="btn-del"  onclick="app.admin.excluirProduto(${p.id})">Excluir</button>
        </td>
      </tr>`).join('');
  }

  adicionarUsuario() {
    const nome = document.getElementById('u-nome').value.trim();
    const email = document.getElementById('u-email').value.trim();
    const tel = document.getElementById('u-tel').value.trim();
    const perfil = document.getElementById('u-perfil').value;
    if (!nome || !email) { this.toast.exibir('Nome e e-mail são obrigatórios!'); return; }
    this.gerenciadorUsuarios.adicionar(nome, email, tel, perfil);
    document.getElementById('u-nome').value = '';
    document.getElementById('u-email').value = '';
    document.getElementById('u-tel').value = '';
    this.gerenciadorUsuarios.renderizarTabela();
    this.toast.exibir('Usuário cadastrado!');
  }

  toggleUsuario(id) {
    this.gerenciadorUsuarios.alternarStatus(id);
    this.gerenciadorUsuarios.renderizarTabela();
  }

  excluirUsuario(id) {
    this.gerenciadorUsuarios.remover(id);
    this.gerenciadorUsuarios.renderizarTabela();
    this.toast.exibir('Usuário excluído');
  }

  adicionarCupom() {
    const codigo = document.getElementById('c-codigo').value.trim().toUpperCase();
    const desconto = parseInt(document.getElementById('c-desconto').value);
    const desc = document.getElementById('c-desc').value.trim();
    if (!codigo || isNaN(desconto)) { this.toast.exibir('Preencha código e desconto!'); return; }
    if (this.catalogo.buscarCupom(codigo)) { this.toast.exibir('Cupom já existe!'); return; }
    this.catalogo.adicionarCupom(codigo, desconto, desc || `${desconto}% de desconto`);
    document.getElementById('c-codigo').value = '';
    document.getElementById('c-desconto').value = '';
    document.getElementById('c-desc').value = '';
    this.renderizarCupons();
    this.toast.exibir(`Cupom ${codigo} criado!`);
  }

  excluirCupom(codigo) {
    this.catalogo.removerCupom(codigo);
    this.renderizarCupons();
    this.toast.exibir('Cupom removido');
  }

  renderizarCupons() {
    document.getElementById('cuponsGrid').innerHTML = this.catalogo.cupons.map(c => `
      <div class="coupon-card-admin">
        <button class="coupon-del" onclick="app.admin.excluirCupom('${c.codigo}')">✕</button>
        <div class="coupon-code">${c.codigo}</div>
        <div class="coupon-desc">${c.descricao}</div>
        <span class="coupon-discount">${c.desconto}% OFF</span>
      </div>`).join('');
  }

  adicionarRota() {
    const bairro = document.getElementById('q-bairro').value.trim();
    const km = parseFloat(document.getElementById('q-km').value);
    const frete = parseFloat(document.getElementById('q-frete').value);
    const tempo = document.getElementById('q-tempo').value.trim();
    if (!bairro || isNaN(km) || isNaN(frete)) { this.toast.exibir('Preencha bairro, km e frete'); return; }
    this.gerenciadorRotas.adicionar(bairro, km, frete, tempo);
    document.getElementById('q-bairro').value = '';
    document.getElementById('q-km').value = '';
    document.getElementById('q-frete').value = '';
    document.getElementById('q-tempo').value = '';
    this.gerenciadorRotas.renderizarTabela();
    this.toast.exibir('Rota adicionada!');
  }

  excluirRota(id) {
    this.gerenciadorRotas.remover(id);
    this.gerenciadorRotas.renderizarTabela();
    this.toast.exibir('Rota removida.');
  }

  renderizarTudo() {
    this.renderizarProdutos();
    this.gerenciadorUsuarios.renderizarTabela();
    this.renderizarCupons();
    this.gerenciadorRotas.renderizarTabela();
  }
}

class App {
  constructor() {
    // Instancia todos os subsistemas
    this.toast = new Toast();
    this.catalog = new Catalogo();
    this.carrinho = new Carrinho(this.toast);
    this.gerenciadorUsuarios = new GerenciadorUsuarios();
    this.gerenciadorRotas = new GerenciadorRotas();
    this.modal = new Modal(this.catalog, this.carrinho, this.toast);
    this.auth = new Auth(this.gerenciadorUsuarios, this.toast, (p) => this.navigate(p));
    this.admin = new PainelAdmin(
      this.catalog,
      this.gerenciadorUsuarios,
      this.gerenciadorRotas,
      this.toast
    );
  }

  navigate(pagina) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('page-' + pagina).classList.add('active');

    if (pagina === 'home') this.catalog.renderizarHome();
    if (pagina === 'cart') this.carrinho.renderizar();
    if (pagina === 'admin') this.admin.renderizarTudo();
  }

  init() {
    this.catalog.renderizarHome();
  }
}

const app = new App();
app.init();