-- Funções opcionais: o facilitador escolhe se escala alguém ou não.
-- Ex.: na Transmissão, a Câmera Grua pode ficar fixa no local sem operador, e a Câmera Móvel nem sempre é usada.
-- A sugestão automática ("Criar automático" / "Sugerir") deixa essas funções de fora; a escolha é manual.
-- Vazias, não contam como "vaga aberta".

alter table funcoes add column if not exists opcional boolean not null default false;

update funcoes set opcional = true
 where nome in ('Câmera Grua', 'Câmera Móvel')
   and ministerio_id in (select id from ministerios where nome = 'Transmissão');
