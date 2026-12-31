import { boneco, estudio, lp, luz, po, praia, ss } from 'motor';

const HEROI = { pele: '#d99a72', cabelo: '#4a2c20', roupa: '#2f9c95', calca: '#3a3f63', estilo: 'cacho' };

// Cada cenário monta a cena em s e devolve a animação.
// t é o segundo da cena, já ajustado à narração: escreva a ação para o "dur" do roteiro.
export const cenarios = {
  gancho(s) {
    estudio(s);
    const heroi = boneco(s, HEROI);
    const objeto = luz(s, 1.3);
    return (t) => {
      const k = ss(t, 1, 1.6);
      heroi.pose(t, { feliz: 1, maoD: [0.7, lp(0.75, 2, k), 0.25 + Math.sin(t * 9) * 0.15 * k] });
      objeto.position.set(-1.3, 1.8 + Math.sin(t * 2) * 0.15, 0.5);
      objeto.pulse(t);
    };
  },

  resposta(s) {
    const mar = praia(s, false);
    const poeira = po(s, 18, '#fff0c8');
    const heroi = boneco(s, HEROI);
    const objeto = luz(s, 1.3);
    return (t) => {
      mar(t);
      poeira(t);
      const k = ss(t, 0.5, 2.5);
      heroi.pose(t, {
        feliz: 1,
        pit: -0.2 * k,
        maoE: [-0.6, lp(0.75, 2.1, k), 0.2],
        maoD: [0.6, lp(0.75, 2.1, k), 0.2],
      });
      objeto.position.set(0, lp(1.4, 3.1, k), 0.5);
      objeto.pulse(t);
    };
  },
};

// Cena da capa: monte em s e devolva a posição e o alvo da câmera.
export function capa(s) {
  praia(s, false)(1);
  boneco(s, HEROI).pose(1, { feliz: 1, maoD: [0.7, 2, 0.3] });
  luz(s, 1.3).position.set(-1.1, 2, 0.5);
  return { cam: [0, 1.9, 10.6], olha: [0, 2.75, 0] };
}
