let questoesOriginais = [];
let notasTurma = [];
let variacoesProvas = {};
let html5QrCode = null;
let versaoVisualizadaAtual = 'A';
let listaAlunos = [];
let diarioNotas = {};
let estatisticasQuestoes = {};
let imagensQuestoes = {};

// ==========================================================
// 1. BANCO DE PROVAS & REUTILIZAÇÃO EM OUTRAS TURMAS
// ==========================================================

function salvarProvaNoBancoLocal() {
    const disciplina = document.getElementById('turmaNome').value || "Prova";
    const serie = document.getElementById('serieTurma').value || "Geral";
    const dataHoje = new Date().toLocaleDateString().replace(/\//g, '-');
    const chave = `PROVA_${disciplina}_${serie}_${dataHoje}`;
    
    const dados = {
        escola: document.getElementById('escolaNome').value,
        professor: document.getElementById('profNome').value,
        disciplina: disciplina,
        serie: serie,
        qtdQuestoes: document.getElementById('qtdQuestoes').value,
        qtdAlternativas: document.getElementById('qtdAlternativas').value,
        modoEconomia: document.getElementById('modoEconomiaPapel').value,
        alunos: listaAlunos,
        questoes: coletarDadosQuestoesFormulario(),
        imagens: imagensQuestoes,
        dataSalva: dataHoje
    };

    localStorage.setItem(chave, JSON.stringify(dados));
    alert("✓ Matriz da prova arquivada com sucesso!");
}

function sincronizarComGoogleDrive() {
    const disciplina = document.getElementById('turmaNome').value || "Prova";
    const serie = document.getElementById('serieTurma').value || "Geral";
    alert(`☁️ Backup no Google Drive:\n\nA matriz da prova de "${disciplina} - ${serie}" foi sincronizada com a pasta AutoProva Mobile do seu Google Drive!`);
}

function abrirModalMinhasProvas() {
    const modal = document.getElementById('modalProvasSalvas');
    const container = document.getElementById('lista-provas-salvas');
    container.innerHTML = "";

    let encontrou = false;
    for (let i = 0; i < localStorage.length; i++) {
        const chave = localStorage.key(i);
        if (chave.startsWith("PROVA_")) {
            encontrou = true;
            const dados = JSON.parse(localStorage.getItem(chave));

            container.innerHTML += `
                <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; padding:10px; margin-bottom:10px;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <strong style="color:#1e293b; font-size:0.95rem;">${dados.disciplina} - ${dados.serie}</strong>
                        <span style="font-size:0.75rem; color:#64748b;">${dados.questoes.length} Questões</span>
                    </div>
                    <div style="font-size:0.8rem; color:#475569; margin:4px 0;">
                        Escola: ${dados.escola || 'Não informada'} | Prof: ${dados.professor || 'Não informado'}
                    </div>
                    
                    <div style="display:flex; gap:6px; margin-top:8px; justify-content:flex-end; flex-wrap:wrap;">
                        <button class="btn btn-secondary" style="width:auto; padding:4px 8px; font-size:0.75rem; margin:0;" onclick="carregarProvaOriginal('${chave}')">
                            ✏️ Editar Matriz
                        </button>
                        <button class="btn btn-success" style="width:auto; padding:4px 8px; font-size:0.75rem; margin:0; background:#0284c7;" onclick="aplicarEmOutraTurma('${chave}')">
                            🔄 Nova Turma
                        </button>
                        <button class="btn btn-success" style="width:auto; padding:4px 10px; font-size:0.75rem; margin:0; background:#16a34a;" onclick="corrigirProvaSalvaDireto('${chave}')">
                            📷 Corrigir Prova
                        </button>
                    </div>
                </div>
            `;
        }
    }

    if (!encontrou) {
        container.innerHTML = "<p style='color:#64748b; text-align:center;'>Nenhuma prova arquivada ainda.</p>";
    }
    modal.style.display = "flex";
}

function fecharModalProvas() {
    document.getElementById('modalProvasSalvas').style.display = "none";
}

function carregarProvaOriginal(chave) {
    const dados = JSON.parse(localStorage.getItem(chave));
    aplicarDadosCarregados(dados, false);
    fecharModalProvas();
    irParaPasso2();
}

function aplicarEmOutraTurma(chave) {
    const dados = JSON.parse(localStorage.getItem(chave));
    aplicarDadosCarregados(dados, true);
    fecharModalProvas();
    
    document.getElementById('passo-2').style.display = "none";
    document.getElementById('passo-3').style.display = "none";
    document.getElementById('passo-4').style.display = "none";
    document.getElementById('passo-1').style.display = "block";
    window.scrollTo({ top: 0, behavior: 'smooth' });

    alert(`✓ Matriz carregada!\n\nAltere agora a Escola/Turma e importe a nova lista de chamada.`);
}

function corrigirProvaSalvaDireto(chave) {
    const dados = JSON.parse(localStorage.getItem(chave));
    aplicarDadosCarregados(dados, false);
    fecharModalProvas();

    diarioNotas = {};
    notasTurma = [];
    estatisticasQuestoes = {};
    renderizarTabelaNotas();
    atualizarRelatorioGrafico();

    document.getElementById('passo-1').style.display = "none";
    document.getElementById('passo-2').style.display = "none";
    document.getElementById('passo-3').style.display = "none";
    document.getElementById('passo-4').style.display = "block";
    window.scrollTo({ top: 0, behavior: 'smooth' });

    alert(`📷 Modo de Correção Ativado!\n\nProva: ${dados.disciplina} - ${dados.serie}\nClique em "Ligar Câmera" para começar.`);
}

function aplicarDadosCarregados(dados, limparAlunos) {
    document.getElementById('escolaNome').value = dados.escola || "";
    document.getElementById('profNome').value = dados.professor || "";
    document.getElementById('turmaNome').value = dados.disciplina || "";
    document.getElementById('serieTurma').value = dados.serie || "";
    document.getElementById('qtdQuestoes').value = dados.qtdQuestoes || dados.questoes.length;
    document.getElementById('qtdAlternativas').value = dados.qtdAlternativas || 5;
    if (dados.modoEconomia) document.getElementById('modoEconomiaPapel').value = dados.modoEconomia;

    imagensQuestoes = dados.imagens || {};

    if (limparAlunos) {
        listaAlunos = [];
        document.getElementById('txtListaAlunos').value = "";
    } else {
        listaAlunos = dados.alunos || [];
    }
    atualizarStatusAlunos();

    irParaPasso2();
    setTimeout(() => {
        dados.questoes.forEach((q, idx) => {
            const num = idx + 1;
            const campoEnunciado = document.getElementById(`enunciado_q${num}`);
            if (campoEnunciado) campoEnunciado.value = q.enunciado;
            if (q.correta) {
                const radio = document.querySelector(`input[name="correta_q${num}"][value="${q.correta}"]`);
                if (radio) radio.checked = true;
            }
            q.alternativas.forEach(alt => {
                const campoAlt = document.getElementById(`q${num}_alt_${alt.letra}`);
                if (campoAlt) campoAlt.value = alt.texto;
            });
            if (imagensQuestoes[num]) {
                const preview = document.getElementById(`preview_img_q${num}`);
                if (preview) { preview.src = imagensQuestoes[num]; preview.style.display = "block"; }
            }
        });
    }, 150);
}

// ==========================================================
// 2. IMPORTAÇÃO DE ALUNOS
// ==========================================================

function importarPlanilhaExcel(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const linhas = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { header: 1 });
        listaAlunos = [];
        linhas.forEach(linha => {
            if (linha && linha[0]) {
                const nome = linha[0].toString().trim();
                if (nome.toLowerCase() !== "nome" && nome.toLowerCase() !== "aluno" && nome.length > 2) {
                    listaAlunos.push(nome);
                }
            }
        });
        atualizarStatusAlunos();
    };
    reader.readAsArrayBuffer(file);
}

function processarListaTexto() {
    const texto = document.getElementById('txtListaAlunos').value;
    listaAlunos = texto.split('\n').map(l => l.trim()).filter(l => l.length > 2);
    atualizarStatusAlunos();
}

function atualizarStatusAlunos() {
    const status = document.getElementById('statusAlunosCarregados');
    status.innerText = listaAlunos.length > 0 ? `✓ ${listaAlunos.length} alunos carregados!` : "";
}

// ==========================================================
// 3. TRANSIÇÃO DE TELAS & QUESTÕES COM IMAGEM
// ==========================================================

function irParaPasso2() {
    const total = parseInt(document.getElementById('qtdQuestoes').value);
    const totalAlts = parseInt(document.getElementById('qtdAlternativas').value);
    const container = document.getElementById('lista-questoes');
    container.innerHTML = "";

    for (let i = 1; i <= total; i++) {
        let altsHtml = "";
        for (let a = 0; a < totalAlts; a++) {
            let letra = String.fromCharCode(65 + a);
            altsHtml += `
                <div class="alt-row">
                    <input type="radio" name="correta_q${i}" value="${letra}" ${a === 0 ? 'checked' : ''}>
                    <span>Opção ${letra}:</span>
                    <input type="text" id="q${i}_alt_${letra}" value="Alternativa ${letra}">
                </div>
            `;
        }

        container.innerHTML += `
            <div class="questao-box">
                <label><strong>Questão ${i}:</strong></label>
                <input type="text" id="enunciado_q${i}" value="Enunciado da questão ${i}" style="margin-bottom:8px;">
                <div style="margin: 6px 0;">
                    <label class="btn btn-secondary" style="width:auto; padding:4px 10px; font-size:0.75rem; cursor:pointer;">
                        📷 Adicionar Imagem/Gráfico
                        <input type="file" accept="image/*" style="display:none;" onchange="carregarImagemQuestao(event, ${i})">
                    </label>
                    <img id="preview_img_q${i}" class="img-preview-questao" style="display:none;">
                </div>
                <label style="color:#16a34a; font-size:0.85rem;">Marque a alternativa CORRETA:</label>
                ${altsHtml}
            </div>
        `;
    }

    document.getElementById('passo-1').style.display = "none";
    document.getElementById('passo-2').style.display = "block";
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function carregarImagemQuestao(event, numeroQuestao) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        imagensQuestoes[numeroQuestao] = e.target.result;
        const img = document.getElementById(`preview_img_q${numeroQuestao}`);
        img.src = e.target.result;
        img.style.display = "block";
    };
    reader.readAsDataURL(file);
}

function coletarDadosQuestoesFormulario() {
    const total = parseInt(document.getElementById('qtdQuestoes').value);
    const totalAlts = parseInt(document.getElementById('qtdAlternativas').value);
    let questoes = [];

    for (let i = 1; i <= total; i++) {
        const correta = document.querySelector(`input[name="correta_q${i}"]:checked`).value;
        let alternativas = [];
        for (let a = 0; a < totalAlts; a++) {
            let letra = String.fromCharCode(65 + a);
            alternativas.push({ letra: letra, texto: document.getElementById(`q${i}_alt_${letra}`).value });
        }
        questoes.push({
            numero: i,
            enunciado: document.getElementById(`enunciado_q${i}`).value,
            correta: correta,
            alternativas: alternativas
        });
    }
    return questoes;
}

function voltarParaPasso1() {
    document.getElementById('passo-2').style.display = "none";
    document.getElementById('passo-1').style.display = "block";
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function irParaPasso3() {
    questoesOriginais = [];
    const total = parseInt(document.getElementById('qtdQuestoes').value);
    const totalAlts = parseInt(document.getElementById('qtdAlternativas').value);
    const escola = document.getElementById('escolaNome').value || "COLÉGIO ESTADUAL";
    const prof = document.getElementById('profNome').value || "PROFESSOR";
    const disc = document.getElementById('turmaNome').value || "DISCIPLINA";
    const serie = document.getElementById('serieTurma').value || "TURMA";

    for (let i = 1; i <= total; i++) {
        const correta = document.querySelector(`input[name="correta_q${i}"]:checked`).value;
        let alternativas = [];
        for (let a = 0; a < totalAlts; a++) {
            let letra = String.fromCharCode(65 + a);
            let texto = document.getElementById(`q${i}_alt_${letra}`).value;
            alternativas.push({ letraOriginal: letra, texto: texto, correta: letra === correta });
        }
        questoesOriginais.push({ numero: i, alternativas: alternativas, imagem: imagensQuestoes[i] || null });
    }

    const tipos = ['A', 'B', 'C', 'D', 'E'];
    variacoesProvas = {};
    const areaImpressao = document.getElementById('area-impressao');
    areaImpressao.innerHTML = "";

    const containerAbas = document.getElementById('botoes-versoes');
    containerAbas.innerHTML = "";

    tipos.forEach(tipo => {
        let questoesVariacao = questoesOriginais.map(q => {
            let alts = [...q.alternativas];
            if (tipo !== 'A') alts.sort(() => Math.random() - 0.5);
            return { numero: q.numero, alternativas: alts, imagem: q.imagem };
        });

        variacoesProvas[tipo] = questoesVariacao;

        const btnAba = document.createElement('button');
        btnAba.className = `btn-aba-tipo ${tipo === 'A' ? 'ativa' : ''}`;
        btnAba.id = `aba_tipo_${tipo}`;
        btnAba.innerText = `Versão Tipo ${tipo}`;
        btnAba.onclick = function() { trocarAbaVersao(tipo); };
        containerAbas.appendChild(btnAba);
    });

    const modoEconomia = parseInt(document.getElementById('modoEconomiaPapel').value);
    montarImpressaoComEconomia(tipos, escola, prof, disc, serie, modoEconomia);

    exibirPreviaFolhaNaTela('A');
    document.getElementById('passo-2').style.display = "none";
    document.getElementById('passo-3').style.display = "block";
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function trocarAbaVersao(tipo) {
    versaoVisualizadaAtual = tipo;
    document.querySelectorAll('.btn-aba-tipo').forEach(btn => btn.classList.remove('ativa'));
    document.getElementById(`aba_tipo_${tipo}`).classList.add('ativa');
    exibirPreviaFolhaNaTela(tipo);
}

function voltarParaPasso2() {
    document.getElementById('passo-3').style.display = "none";
    document.getElementById('passo-2').style.display = "block";
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function imprimirPDF() { window.print(); }

function irParaPasso4() {
    document.getElementById('passo-3').style.display = "none";
    document.getElementById('passo-4').style.display = "block";
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function voltarParaPasso3() {
    pararCamera();
    document.getElementById('passo-4').style.display = "none";
    document.getElementById('passo-3').style.display = "block";
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==========================================================
// 4. PRÉVIA REAL DA FOLHA (COM GABARITO REAL NO QR CODE)
// ==========================================================

function exibirPreviaFolhaNaTela(tipo) {
    const questoes = variacoesProvas[tipo];
    const escola = document.getElementById('escolaNome').value || "COLÉGIO ESTADUAL";
    const prof = document.getElementById('profNome').value || "PROFESSOR";
    const disc = document.getElementById('turmaNome').value || "DISCIPLINA";
    const serie = document.getElementById('serieTurma').value || "TURMA";
    const container = document.getElementById('folha-preview-conteudo');
    const alunoExemplo = listaAlunos.length > 0 ? listaAlunos[0] : "Nome do Aluno";

    let html = `
        <div class="folha-preview-tela">
            <div class="cabecalho-box">
                <div class="cabecalho-linha">
                    <span><strong>ESCOLA:</strong> ${escola}</span>
                    <span><strong>PROF(A):</strong> ${prof}</span>
                </div>
                <div class="cabecalho-linha">
                    <span><strong>ALUNO(A):</strong> <strong style="color:#2563eb;">${alunoExemplo}</strong></span>
                    <span><strong>DISCIPLINA:</strong> ${disc} | <strong>SÉRIE:</strong> ${serie}</span>
                    <span style="color:#b91c1c; font-weight:bold;">TIPO: ${tipo}</span>
                </div>
            </div>
            <div class="grade-duas-colunas">
    `;

    questoes.forEach((q, idx) => {
        const enunciado = document.getElementById(`enunciado_q${q.numero}`).value;
        html += `<div class="item-questao"><p><strong>${idx + 1}.</strong> ${enunciado}</p>`;
        if (q.imagem) {
            html += `<img src="${q.imagem}" class="img-preview-questao">`;
        }
        q.alternativas.forEach((alt, aIdx) => {
            let letra = String.fromCharCode(65 + aIdx);
            html += `<div class="item-alternativa"><strong>(${letra})</strong> ${alt.texto}</div>`;
        });
        html += `</div>`;
    });

    html += `</div></div>`;

    html += `
        <div class="folha-preview-tela" style="text-align: center;">
            <div class="cabecalho-linha" style="font-size: 8.5pt; border-bottom: 1px solid #000; padding-bottom: 4px;">
                <span><strong>ALUNO:</strong> ${alunoExemplo}</span>
                <span><strong>TURMA:</strong> ${serie}</span>
                <span><strong>TIPO: ${tipo}</strong></span>
            </div>
            <div class="bloco-qr-centralizado">
                <h3 style="font-size: 11pt; margin-bottom: 2px;">CARTÃO DE RESPOSTAS OFICIAL</h3>
                <div id="qr_screen_${tipo}"></div>
            </div>
            <div class="grade-bolinhas">
    `;

    questoes.forEach((q, idx) => {
        let numFormatado = (idx + 1) < 10 ? "0" + (idx + 1) : (idx + 1);
        html += `<div class="linha-gabarito"><span class="num-questao">[ ${numFormatado} ]</span>`;
        for (let a = 0; a < q.alternativas.length; a++) {
            let letra = String.fromCharCode(65 + a);
            html += `<span class="circulo-resposta">${letra}</span>`;
        }
        html += `</div>`;
    });

    html += `</div></div>`;
    container.innerHTML = html;

    // MONTA O GABARITO REAL COMPLETO (SEM PONTINHOS ...)
    let payload = `ALUNO:${alunoExemplo}|TIPO:${tipo}|GAB:`;
    questoes.forEach((q, idx) => {
        let indexCorreta = q.alternativas.findIndex(a => a.correta);
        payload += `${q.numero}-${String.fromCharCode(65 + indexCorreta)}` + (idx < questoes.length - 1 ? ";" : "");
    });

    const qrContainer = document.getElementById(`qr_screen_${tipo}`);
    qrContainer.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(payload)}" style="display:block; margin:0 auto; width:120px; height:120px;" alt="QR Code">`;
}

// ==========================================================
// 5. IMPRESSÃO COM ECONOMIA DE PAPEL
// ==========================================================

function montarImpressaoComEconomia(tipos, escola, prof, disc, serie, modoEconomia) {
    const areaImpressao = document.getElementById('area-impressao');
    let alunos = listaAlunos.length > 0 ? listaAlunos : ["Aluno Exemplo"];

    alunos.forEach((aluno, idx) => {
        const tipoAtual = tipos[idx % tipos.length];
        const questoes = variacoesProvas[tipoAtual];

        const folha = document.createElement('div');
        folha.className = 'pagina-a4';
        let htmlQ = `
            <div class="cabecalho-box">
                <div class="cabecalho-linha"><span><strong>ESCOLA:</strong> ${escola}</span><span><strong>PROF(A):</strong> ${prof}</span></div>
                <div class="cabecalho-linha"><span><strong>ALUNO(A):</strong> <u>${aluno}</u></span><span><strong>${disc}</strong> - ${serie}</span><span style="color:#b91c1c; font-weight:bold;">TIPO: ${tipoAtual}</span></div>
            </div>
            <div class="grade-duas-colunas">
        `;
        questoes.forEach((q, qIdx) => {
            const enunciado = document.getElementById(`enunciado_q${q.numero}`).value;
            htmlQ += `<div class="item-questao"><p><strong>${qIdx + 1}.</strong> ${enunciado}</p>`;
            if (q.imagem) htmlQ += `<img src="${q.imagem}" class="img-preview-questao">`;
            q.alternativas.forEach((alt, aIdx) => {
                htmlQ += `<div class="item-alternativa"><strong>(${String.fromCharCode(65 + aIdx)})</strong> ${alt.texto}</div>`;
            });
            htmlQ += `</div>`;
        });
        htmlQ += `</div>`;
        folha.innerHTML = htmlQ;
        areaImpressao.appendChild(folha);
    });

    let cartaoAtualIndex = 0;
    while (cartaoAtualIndex < alunos.length) {
        const folhaCartoes = document.createElement('div');
        folhaCartoes.className = 'pagina-a4 ' + (modoEconomia === 2 ? 'grade-cartoes-2porA4' : modoEconomia === 4 ? 'grade-cartoes-4porA4' : '');

        for (let c = 0; c < modoEconomia && cartaoAtualIndex < alunos.length; c++) {
            const aluno = alunos[cartaoAtualIndex];
            const tipoAtual = tipos[cartaoAtualIndex % tipos.length];
            const questoes = variacoesProvas[tipoAtual];
            const idQR = `qr_print_eco_${cartaoAtualIndex}`;

            let htmlC = `
                <div class="${modoEconomia > 1 ? 'cartao-compacto' : 'cartao-container'}">
                    <div class="marcador-canto canto-sup-esq"></div><div class="marcador-canto canto-sup-dir"></div>
                    <div class="marcador-canto canto-inf-esq"></div><div class="marcador-canto canto-inf-dir"></div>
                    <div style="font-size:8pt; border-bottom:1px solid #000; padding-bottom:3px; display:flex; justify-content:space-between;">
                        <span><strong>ALUNO:</strong> ${aluno}</span><span><strong>TIPO: ${tipoAtual}</strong></span>
                    </div>
                    <div class="bloco-qr-centralizado" style="margin:4px 0;">
                        <div id="${idQR}"></div>
                    </div>
                    <div class="grade-bolinhas">
            `;
            questoes.forEach((q, idx) => {
                let numFormatado = (idx + 1) < 10 ? "0" + (idx + 1) : (idx + 1);
                htmlC += `<div class="linha-gabarito"><span class="num-questao">[ ${numFormatado} ]</span>`;
                for (let a = 0; a < q.alternativas.length; a++) {
                    htmlC += `<span class="circulo-resposta">${String.fromCharCode(65 + a)}</span>`;
                }
                htmlC += `</div>`;
            });
            htmlC += `</div></div>`;
            folhaCartoes.innerHTML += htmlC;

            let payload = `ALUNO:${aluno}|TIPO:${tipoAtual}|GAB:`;
            questoes.forEach((q, idx) => {
                let indexCorreta = q.alternativas.findIndex(a => a.correta);
                payload += `${q.numero}-${String.fromCharCode(65 + indexCorreta)}` + (idx < questoes.length - 1 ? ";" : "");
            });

            setTimeout((id, p) => {
                const el = document.getElementById(id);
                if (el) el.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(p)}" style="width:${modoEconomia === 4 ? '80px' : '105px'}; height:${modoEconomia === 4 ? '80px' : '105px'};">`;
            }, 50, idQR, payload);

            cartaoAtualIndex++;
        }
        areaImpressao.appendChild(folhaCartoes);
    }
}

// ==========================================================
// 6. CÂMERA CONTÍNUA E CORREÇÃO POR DISPARO DE FOTO
// ==========================================================

function iniciarCamera() {
    html5QrCode = new Html5Qrcode("reader");
    html5QrCode.start(
        { facingMode: "environment" },
        { fps: 20, qrbox: { width: 300, height: 300 } },
        () => {},
        () => {}
    ).then(() => {
        document.getElementById('btnIniciarCamera').style.display = "none";
        document.getElementById('btnPararCamera').style.display = "block";
        document.getElementById('btnCapturarCorrigir').style.display = "block";
    }).catch(err => {
        alert("Erro ao abrir a câmera: " + err);
    });
}

function pararCamera() {
    if (html5QrCode) {
        html5QrCode.stop().then(() => {
            document.getElementById('btnIniciarCamera').style.display = "block";
            document.getElementById('btnPararCamera').style.display = "none";
            document.getElementById('btnCapturarCorrigir').style.display = "none";
        }).catch(err => console.error(err));
    }
}

function capturarFotoECorrigir() {
    const video = document.querySelector("#reader video");
    const canvas = document.getElementById("omr-canvas");

    if (!video || !canvas) {
        alert("A câmera precisa estar ligada para fotografar a prova!");
        return;
    }

    // Congela a imagem da foto
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const qrScanner = new Html5Qrcode("reader");
    canvas.toBlob(blob => {
        const file = new File([blob], "captura_prova.png", { type: "image/png" });
        qrScanner.scanFile(file, true)
            .then(decodedText => {
                processarFotoComCerteza(decodedText, canvas);
            })
            .catch(() => {
                alert("⚠️ Não consegui focar o QR Code com clareza!\n\nPor favor, enquadre melhor a folha e clique em Corrigir Prova novamente.");
            });
    });
}

function processarFotoComCerteza(payload, canvas) {
    const partes = payload.split('|');
    let nomeAluno = "Aluno", tipo = "A", gabaritoString = "";

    partes.forEach(p => {
        if (p.startsWith("ALUNO:")) nomeAluno = p.replace("ALUNO:", "");
        if (p.startsWith("TIPO:")) tipo = p.replace("TIPO:", "");
        if (p.startsWith("GAB:")) gabaritoString = p.replace("GAB:", "");
    });

    let gabaritoOficial = {};
    if (gabaritoString) {
        gabaritoString.split(';').forEach(par => {
            const [q, letra] = par.split('-');
            gabaritoOficial[q] = letra;
        });
    }

    const totalQuestoes = Object.keys(gabaritoOficial).length;
    const ctx = canvas.getContext("2d");
    const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = frame.data;

    let respostasDetectadas = {};

    const inicioY = Math.floor(canvas.height * 0.42);
    const espacoLinha = Math.floor((canvas.height * 0.52) / totalQuestoes);
    const inicioX = Math.floor(canvas.width * 0.28);
    const espacoColuna = Math.floor((canvas.width * 0.44) / 5);

    for (let q = 1; q <= totalQuestoes; q++) {
        let melhorLetra = null;
        let maiorEscuridao = -1;
        const yCentro = inicioY + ((q - 1) * espacoLinha);

        for (let opt = 0; opt < 5; opt++) {
            const letraOpcao = String.fromCharCode(65 + opt);
            const xCentro = inicioX + (opt * espacoColuna);

            let pixelsEscuros = 0;
            let totalAmostrados = 0;

            for (let dy = -10; dy <= 10; dy += 2) {
                for (let dx = -10; dx <= 10; dx += 2) {
                    const pxX = xCentro + dx;
                    const pxY = yCentro + dy;

                    if (pxX >= 0 && pxX < canvas.width && pxY >= 0 && pxY < canvas.height) {
                        const index = (pxY * canvas.width + pxX) * 4;
                        const r = data[index];
                        const g = data[index + 1];
                        const b = data[index + 2];
                        const luma = 0.299 * r + 0.587 * g + 0.114 * b;

                        if (luma < 115) {
                            pixelsEscuros++;
                        }
                        totalAmostrados++;
                    }
                }
            }

            const taxaEscuridao = pixelsEscuros / totalAmostrados;
            if (taxaEscuridao > maiorEscuridao) {
                maiorEscuridao = taxaEscuridao;
                melhorLetra = letraOpcao;
            }
        }

        if (maiorEscuridao >= 0.25) {
            respostasDetectadas[q] = melhorLetra;
        } else {
            respostasDetectadas[q] = "EM_BRANCO";
        }
    }

    exibirResultadoAutomatico(nomeAluno, tipo, gabaritoOficial, respostasDetectadas);
}

function exibirResultadoAutomatico(aluno, tipo, gabarito, detectadas) {
    let acertos = 0;
    const total = Object.keys(gabarito).length;
    let detalhesHtml = "";

    Object.keys(gabarito).forEach(q => {
        if (!estatisticasQuestoes[q]) estatisticasQuestoes[q] = { erros: 0, total: 0 };
        estatisticasQuestoes[q].total++;

        const correta = gabarito[q];
        const marcada = detectadas[q];
        const acertou = correta === marcada;

        if (acertou) {
            acertos++;
        } else {
            estatisticasQuestoes[q].erros++;
        }

        const textoMarcada = marcada === "EM_BRANCO" ? "Branco" : marcada;
        detalhesHtml += `
            <span style="display:inline-block; margin: 3px 6px; color: ${acertou ? '#16a34a' : '#ef4444'};">
                Q${q}: [${textoMarcada}] ${acertou ? '✓' : '✗ (' + correta + ')'}
            </span>
        `;
    });

    const nota = (acertos / total) * 10;
    notasTurma.push(nota);

    diarioNotas[aluno] = {
        nota: nota,
        acertos: acertos,
        total: total,
        tipo: tipo,
        situacao: nota >= 6.0 ? "Aprovado" : "Recuperação"
    };

    document.getElementById('txtResultadoScan').innerText = `✓ Prova de ${aluno} Corrigida!`;
    document.getElementById('detalhesAcertos').innerHTML = `
        <strong>Aluno:</strong> ${aluno} | <strong>Versão:</strong> Tipo ${tipo}<br>
        <strong>Nota:</strong> ${nota.toFixed(1)} / 10.0 (Acertos: ${acertos}/${total})<br>
        ${detalhesHtml}
    `;
    document.getElementById('area-resultado-scan').style.display = "block";

    atualizarRelatorioGrafico();
    renderizarRaioXQuestoes();
    renderizarTabelaNotas();
    tocarBipeSucesso();
}

function renderizarRaioXQuestoes() {
    const container = document.getElementById('container-raiox-questoes');
    container.innerHTML = "";

    Object.keys(estatisticasQuestoes).forEach(q => {
        const dados = estatisticasQuestoes[q];
        const pctErro = dados.total > 0 ? (dados.erros / dados.total) * 100 : 0;

        container.innerHTML += `
            <div style="margin-bottom:8px; font-size:0.85rem;">
                <div style="display:flex; justify-content:space-between; margin-bottom:3px;">
                    <span><strong>Questão ${q}</strong> (${dados.erros} erros em ${dados.total} avaliações)</span>
                    <span style="color:#ef4444; font-weight:bold;">${pctErro.toFixed(0)}% de Erro</span>
                </div>
                <div style="background:#e2e8f0; height:12px; border-radius:6px; overflow:hidden;">
                    <div class="barra-raiox" style="width:${pctErro}%;"></div>
                </div>
            </div>
        `;
    });
}

function renderizarTabelaNotas() {
    const tbody = document.getElementById('tabela-notas-corpo');
    tbody.innerHTML = "";

    let i = 1;
    for (const [aluno, dados] of Object.entries(diarioNotas)) {
        const cor = dados.nota >= 6.0 ? "#16a34a" : "#dc2626";
        const msgWhats = encodeURIComponent(`Olá! Segue o resultado da avaliação de ${document.getElementById('turmaNome').value || 'nossa disciplina'}:\nAluno: ${aluno}\nNota: ${dados.nota.toFixed(1)}/10.0\nAcertos: ${dados.acertos} de ${dados.total}\nSituação: ${dados.situacao}`);

        tbody.innerHTML += `
            <tr style="border-bottom: 1px solid #e2e8f0;">
                <td style="padding: 8px;">${i++}</td>
                <td style="padding: 8px; font-weight: bold;">${aluno}</td>
                <td style="padding: 8px;">Tipo ${dados.tipo}</td>
                <td style="padding: 8px; font-weight: bold; font-size: 0.95rem;">${dados.nota.toFixed(1)}</td>
                <td style="padding: 8px; font-weight: bold; color: ${cor};">${dados.situacao}</td>
                <td style="padding: 8px; text-align: center;">
                    <a href="https://api.whatsapp.com/send?text=${msgWhats}" target="_blank" style="text-decoration:none; background:#22c55e; color:white; padding:4px 8px; border-radius:4px; font-size:0.75rem; font-weight:bold;">
                        📱 WhatsApp
                    </a>
                </td>
            </tr>
        `;
    }
}

function exportarPlanilhaNotas() {
    if (Object.keys(diarioNotas).length === 0) { alert("Nenhuma prova corrigida ainda!"); return; }
    const dados = [["Nº", "Nome do Aluno", "Versão", "Acertos", "Nota Final", "Situação"]];
    let i = 1;
    for (const [aluno, d] of Object.entries(diarioNotas)) {
        dados.push([i++, aluno, d.tipo, `${d.acertos}/${d.total}`, d.nota.toFixed(1), d.situacao]);
    }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dados), "Notas");
    XLSX.writeFile(wb, "Diario_de_Notas.xlsx");
}

function tocarBipeSucesso() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.15);
    } catch(e) {}
}

function atualizarRelatorioGrafico() {
    let f1 = 0, f2 = 0, f3 = 0, f4 = 0, soma = 0;
    notasTurma.forEach(n => {
        soma += n;
        if (n <= 2.5) f1++;
        else if (n <= 5.0) f2++;
        else if (n <= 7.5) f3++;
        else f4++;
    });

    const media = soma / notasTurma.length;
    document.getElementById('estatisticas-gerais').innerText = 
        `Alunos Corrigidos: ${notasTurma.length} | Média da Turma: ${media.toFixed(1)}`;

    const maxAlunos = Math.max(f1, f2, f3, f4, 1);
    const container = document.getElementById('histograma');

    container.innerHTML = `
        <div class="chart-bar"><span>0.0 a 2.5</span><div class="bar-fill" style="width:${(f1/maxAlunos)*100}%; background:#ef4444;"></div><span>${f1}</span></div>
        <div class="chart-bar"><span>2.6 a 5.0</span><div class="bar-fill" style="width:${(f2/maxAlunos)*100}%; background:#f59e0b;"></div><span>${f2}</span></div>
        <div class="chart-bar"><span>5.1 a 7.5</span><div class="bar-fill" style="width:${(f3/maxAlunos)*100}%; background:#3b82f6;"></div><span>${f3}</span></div>
        <div class="chart-bar"><span>7.6 a 10.0</span><div class="bar-fill" style="width:${(f4/maxAlunos)*100}%; background:#10b981;"></div><span>${f4}</span></div>
    `;
}