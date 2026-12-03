import { ObjectId } from 'mongodb';
import { obterBanco } from '../config/banco.js';

function colecao() {
  return obterBanco().collection('usuarios');
}

export async function inserir(usuario) {
  const resultado = await colecao().insertOne(usuario);
  return resultado.insertedId;
}

// Busca pelo filtro; se não existir, cria com os dados (upsert em uma única operação)
export async function buscarOuCriar(filtro, dadosNovos) {
  return colecao().findOneAndUpdate(
    filtro,
    { $setOnInsert: dadosNovos },
    { upsert: true, returnDocument: 'after' }
  );
}

export async function buscarTodas(filtro = {}) {
  return colecao().find(filtro).toArray();
}

export async function buscarPorId(id) {
  if (!ObjectId.isValid(id)) return null;
  return colecao().findOne({ _id: new ObjectId(id) });
}

export async function atualizar(id, campos) {
  if (!ObjectId.isValid(id)) return false;
  const resultado = await colecao().updateOne({ _id: new ObjectId(id) }, { $set: campos });
  return resultado.matchedCount > 0;
}

export async function remover(id) {
  if (!ObjectId.isValid(id)) return false;
  const resultado = await colecao().deleteOne({ _id: new ObjectId(id) });
  return resultado.deletedCount > 0;
}
