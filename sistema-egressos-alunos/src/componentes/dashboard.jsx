import React from 'react';
function Dashboard({ alunosDash }) {


const alunosFormados = alunosDash.filter((aluno) => aluno.status === 'formado');
const ParacadaAluno = alunosFormados.map((aluno) => {
    console.log(alunosFormados);
    const ingresso = new Date(aluno.dataIngresso);
    const anoIngresso = ingresso.getFullYear();
    const conclusao = new Date(aluno.dataConclusao);
    const diferencaEmMs =  conclusao - ingresso;
    const diferencaEmDias = diferencaEmMs / (1000 * 60 * 60 * 24);
    return { ...aluno, diferencaEmDias, anoIngresso };
});

const somaDosDias = ParacadaAluno.reduce((acumulador, diasAtual) => acumulador + diasAtual.diferencaEmDias, 0);
const mediaEmDias = somaDosDias / ParacadaAluno.length;
return (
   <p>Media de Integralização: {ParacadaAluno.length === 0 ? 'Ainda não há dados' : mediaEmDias}</p>

);

}
export default Dashboard;