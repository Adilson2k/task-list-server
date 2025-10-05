const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 3000;
const TAREFAS_FILE = path.join(__dirname, 'tarefas.json');

app.use(express.json());

// Função ler tarefas do arquivo
async function lerTarefas() {
  try {
    const data = await fs.readFile(TAREFAS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

// Função para salvar tarefas no arquivo
async function salvarTarefas(tarefas) {
  await fs.writeFile(TAREFAS_FILE, JSON.stringify(tarefas, null, 2), 'utf8');
}

// CREATE - Criar nova tarefa
app.post('/tarefas', async (req, res) => {
  try {
    const { titulo, descricao, status = 'pendente' } = req.body;
    
    if (!titulo) {
      return res.status(400).json({ erro: 'Título é obrigatório' });
    }

    const statusValidos = ['pendente', 'em_andamento', 'concluida', 'cancelada'];
    if (!statusValidos.includes(status)) {
      return res.status(400).json({ 
        erro: 'Status inválido', 
        statusValidos 
      });
    }

    const tarefas = await lerTarefas();
    const novaTarefa = {
      id: tarefas.length > 0 ? Math.max(...tarefas.map(t => t.id)) + 1 : 1,
      titulo,
      descricao: descricao || '',
      status,
      criadaEm: new Date().toISOString()
    };
    
    tarefas.push(novaTarefa);
    await salvarTarefas(tarefas);

    res.status(201).json(novaTarefa);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao criar tarefa', detalhes: err.message });
  }
});

// READ - Listar todas as tarefas
app.get('/tarefas', async (req, res) => {
  try {
    const tarefas = await lerTarefas();
    res.json(tarefas);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao buscar tarefas', detalhes: err.message });
  }
});

// READ - Buscar tarefa por ID
app.get('/tarefas/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const tarefas = await lerTarefas();
    const tarefa = tarefas.find(t => t.id === id);

    if (!tarefa) {
      return res.status(404).json({ erro: 'Tarefa não encontrada' });
    }

    res.json(tarefa);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao buscar tarefa', detalhes: err.message });
  }
});

// UPDATE - Atualizar tarefa
app.put('/tarefas/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { titulo, descricao, status } = req.body;
    
    if (status) {
      const statusValidos = ['pendente', 'em_andamento', 'concluida', 'cancelada'];
      if (!statusValidos.includes(status)) {
        return res.status(400).json({ 
          erro: 'Status inválido', 
          statusValidos 
        });
      }
    }
    
    const tarefas = await lerTarefas();
    const indice = tarefas.findIndex(t => t.id === id);

    if (indice === -1) {
      return res.status(404).json({ erro: 'Tarefa não encontrada' });
    }

    tarefas[indice] = {
      ...tarefas[indice],
      ...(titulo !== undefined && { titulo }),
      ...(descricao !== undefined && { descricao }),
      ...(status !== undefined && { status }),
      atualizadaEm: new Date().toISOString()
    };

    await salvarTarefas(tarefas);
    res.json(tarefas[indice]);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao atualizar tarefa', detalhes: err.message });
  }
});

// DELETE - Deletar tarefa
app.delete('/tarefas/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const tarefas = await lerTarefas();
    const indice = tarefas.findIndex(t => t.id === id);

    if (indice === -1) {
      return res.status(404).json({ erro: 'Tarefa não encontrada' });
    }

    const tarefaRemovida = tarefas.splice(indice, 1)[0];
    await salvarTarefas(tarefas);
    
    res.json({ mensagem: 'Tarefa removida com sucesso', tarefa: tarefaRemovida });
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao deletar tarefa', detalhes: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});