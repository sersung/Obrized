import Link from 'next/link';
import { ArrowLeft, Lock, Server, CreditCard, Users, RefreshCw, FileCheck, ShieldCheck } from 'lucide-react';

export const metadata = {
  title: 'Segurança | Obrized',
  description: 'Como o Obrized protege contas, senhas e dados.',
};

export default function SecurityPage() {
  const features = [
    {
      icon: Lock,
      title: 'Conexão e senhas',
      description: 'O site é servido por HTTPS com HSTS. As senhas são armazenadas com hash (bcrypt) — nunca em texto puro.'
    },
    {
      icon: Server,
      title: 'Onde ficam os dados',
      description: 'Seus registros ficam em um banco Postgres gerenciado (Supabase). O acesso ao banco é feito apenas pelo servidor da aplicação.'
    },
    {
      icon: CreditCard,
      title: 'Pagamentos',
      description: 'Os pagamentos com cartão são processados pela Stripe. O Obrized não armazena números de cartão.'
    },
    {
      icon: Users,
      title: 'Isolamento por conta',
      description: 'Cada consulta é filtrada pela conta autenticada, de modo que um usuário só acessa os próprios registros. O acesso a recursos de IA exige plano pago.'
    },
    {
      icon: RefreshCw,
      title: 'Recuperação de conta',
      description: 'Links de redefinição de senha e de confirmação de e-mail são de uso único, expiram e são guardados apenas como hash.'
    },
    {
      icon: FileCheck,
      title: 'Uso de IA',
      description: 'Ao usar recursos de IA, o conteúdo que você envia (textos, plantas, contratos) é processado pela API Gemini, do Google. Não envie dados que você não queira compartilhar com esse serviço.'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-300 font-sans selection:bg-amber-500/30">
      <div className="max-w-6xl mx-auto px-6 py-16">
        <Link href="/" className="inline-flex items-center text-amber-500 hover:text-amber-400 transition-colors mb-12 group">
          <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
          Voltar para o início
        </Link>
        
        <header className="mb-20 text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center justify-center p-4 bg-amber-500/10 rounded-2xl mb-8 ring-1 ring-amber-500/20">
            <ShieldCheck className="w-10 h-10 text-amber-500" />
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-slate-100 mb-6 tracking-tight">Segurança</h1>
          <p className="text-slate-400 text-xl leading-relaxed">
            Um resumo objetivo das medidas de segurança que o Obrized aplica hoje. O Obrized não possui, no momento, certificações de segurança de terceiros (como SOC 2 ou ISO 27001).
          </p>
        </header>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-24">
          {features.map((feature, i) => (
            <div key={i} className="bg-slate-900/50 border border-slate-800 rounded-2xl p-8 hover:bg-slate-900 transition-colors hover:border-amber-500/30 group">
              <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <feature.icon className="w-6 h-6 text-amber-500" />
              </div>
              <h3 className="text-xl font-semibold text-slate-100 mb-3">{feature.title}</h3>
              <p className="text-slate-400 leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>

        <section className="bg-gradient-to-br from-amber-500/10 to-orange-500/5 border border-amber-500/20 rounded-3xl p-10 md:p-16 text-center">
          <h2 className="text-3xl font-bold text-slate-100 mb-6">Pronto para começar?</h2>
          <p className="text-slate-400 text-lg mb-8 max-w-2xl mx-auto">
            Crie uma conta gratuita e organize seus projetos, materiais e recibos.
          </p>
          <Link href="/register" className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-semibold rounded-lg hover:from-amber-400 hover:to-orange-400 transition-all shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:shadow-[0_0_30px_rgba(245,158,11,0.5)]">
            Comece Gratuitamente
          </Link>
        </section>
      </div>
    </div>
  );
}
