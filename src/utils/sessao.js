import { fromNodeHeaders } from 'better-auth/node';
import { obterAuth } from '../config/auth.js';
import { garantirPorEmail } from '../services/usuarioService.js';
import { naoAutenticado } from './erros.js';

// Middleware: só deixa passar quem tem sessão válida do Better Auth (cookie de login)
async function exigirSessao(req, res, next) {
  const sessao = await obterAuth().api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (!sessao) throw naoAutenticado();
  req.usuarioLogado = sessao.user;
  // id do mesmo usuário na coleção "usuarios", usado como responsável das tarefas
  req.usuarioId = await garantirPorEmail(sessao.user.name, sessao.user.email);
  next();
}

export { exigirSessao };
