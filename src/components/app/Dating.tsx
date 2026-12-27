import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Heart, Loader2, Lock, X } from "lucide-react";
import { toast } from "sonner";
import {
  chooseDating,
  datingMatches,
  datingQueue,
  datingState,
  GENDERS,
  leaveDating,
  saveDatingProfile,
  setBirthDate,
  type DatingCard,
  type DatingProfile,
  type Gender,
} from "@/lib/dating.functions";
import { Avatar } from "./bits";
import { PersonActions } from "./Safety";

const GENDER: Record<Gender, string> = {
  mulher: "Mulher",
  homem: "Homem",
  "nao-binario": "Não-binário",
  outro: "Outro",
};
const GENDER_PLURAL: Record<Gender, string> = {
  mulher: "Mulheres",
  homem: "Homens",
  "nao-binario": "Pessoas não-binárias",
  outro: "Outros gêneros",
};
const box = "mt-5 rounded-2xl border border-border bg-card p-5";
const field =
  "w-full rounded-md border border-input bg-muted px-3 py-2 text-sm outline-none focus:border-primary";

/** The 18+ area inside Descobrir: birth date, then a dating profile, then people and matches. */
export function Dating() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["dating"],
    queryFn: () => datingState(),
  });
  const [editing, setEditing] = useState(false);
  if (isLoading)
    return <p className="mt-6 text-center text-sm text-muted-foreground">Carregando…</p>;
  if (isError || !data)
    return (
      <p className={`${box} text-center text-sm text-muted-foreground`}>
        Não deu para abrir esta área agora. Tente de novo em instantes.
      </p>
    );
  if (!data.supported || data.access === "menor")
    return (
      <div className={`${box} text-center text-sm text-muted-foreground`}>
        <Lock className="mx-auto mb-2 h-6 w-6 text-secondary" />
        {data.supported
          ? "Esta área é só para maiores de 18 anos."
          : "A área de relacionamento (18+) ainda não está ativa."}
      </div>
    );
  if (data.access === "sem-data") return <BirthDate />;
  if (!data.profile || editing)
    return <DatingForm profile={data.profile} onDone={() => setEditing(false)} />;
  return (
    <>
      <Matches />
      {data.profile.active ? (
        <Queue />
      ) : (
        <p className={`${box} text-center text-sm text-muted-foreground`}>
          Seu perfil está pausado. Ninguém vê você aqui.
        </p>
      )}
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="mx-auto mt-4 block text-sm underline underline-offset-4"
      >
        Editar ou pausar meu perfil 18+
      </button>
    </>
  );
}

function BirthDate() {
  const qc = useQueryClient();
  const [date, setDate] = useState("");
  const [sure, setSure] = useState(false);
  const save = useMutation({
    mutationFn: () => setBirthDate({ data: { date } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["dating"] }),
    onError: (e) => toast.error(e.message),
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (date && sure) save.mutate();
      }}
      className={`${box} space-y-4`}
    >
      <div>
        <h2 className="font-bold">Qual é a sua data de nascimento?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Esta área é só para maiores de 18 anos. Outras pessoas veem sua idade, nunca a data.
        </p>
      </div>
      <input
        type="date"
        required
        value={date}
        min="1910-01-01"
        max={new Date().toISOString().slice(0, 10)}
        onChange={(e) => setDate(e.target.value)}
        aria-label="Data de nascimento"
        className={field}
      />
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={sure}
          onChange={(e) => setSure(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-primary)]"
        />
        Confirmo que a data é verdadeira. Sei que não dá para mudar depois.
      </label>
      <button
        disabled={!date || !sure || save.isPending}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
      >
        {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Continuar
      </button>
    </form>
  );
}

function DatingForm({ profile, onDone }: { profile: DatingProfile | null; onDone: () => void }) {
  const qc = useQueryClient();
  const [about, setAbout] = useState(profile?.about ?? "");
  const [gender, setGender] = useState<Gender | null>(profile?.gender ?? null);
  const [wants, setWants] = useState<Gender[]>(profile?.interested_in ?? []);
  const [min, setMin] = useState(String(profile?.min_age ?? 18));
  const [max, setMax] = useState(String(profile?.max_age ?? 99));
  const [active, setActive] = useState(profile?.active ?? true);
  const ages = Number(min) >= 18 && Number(max) >= Number(min) && Number(max) <= 120;
  const ready = !!gender && wants.length > 0 && ages;
  const done = () => {
    void qc.invalidateQueries({ queryKey: ["dating"] });
    void qc.invalidateQueries({ queryKey: ["dating-queue"] });
    void qc.invalidateQueries({ queryKey: ["dating-matches"] });
    onDone();
  };
  const save = useMutation({
    mutationFn: () =>
      saveDatingProfile({
        data: {
          active,
          about,
          gender: gender!,
          interested_in: wants,
          min_age: Number(min),
          max_age: Number(max),
        },
      }),
    onSuccess: () => {
      toast.success("Perfil 18+ salvo");
      done();
    },
    onError: (e) => toast.error(e.message),
  });
  const leave = useMutation({
    mutationFn: () => leaveDating(),
    onSuccess: () => {
      toast("Você saiu da área 18+");
      done();
    },
    onError: (e) => toast.error(e.message),
  });
  const chip = (on: boolean) =>
    `rounded-md px-3 py-1.5 text-sm ${on ? "bg-brand font-semibold text-primary-foreground" : "border border-border"}`;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) save.mutate();
      }}
      className={`${box} space-y-5`}
    >
      <h2 className="font-bold">Seu perfil 18+</h2>
      <div>
        <p className="text-sm font-semibold">Você é</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {GENDERS.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={gender === g}
              onClick={() => setGender(g)}
              className={chip(gender === g)}
            >
              {GENDER[g]}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-sm font-semibold">Quer conhecer</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {GENDERS.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={wants.includes(g)}
              onClick={() =>
                setWants(wants.includes(g) ? wants.filter((w) => w !== g) : [...wants, g])
              }
              className={chip(wants.includes(g))}
            >
              {GENDER_PLURAL[g]}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Esta escolha não aparece para ninguém.</p>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="font-semibold">Idade de</span>
        <input
          type="number"
          min={18}
          max={120}
          value={min}
          onChange={(e) => setMin(e.target.value)}
          aria-label="Idade mínima"
          className={`${field} !w-20`}
        />
        até
        <input
          type="number"
          min={18}
          max={120}
          value={max}
          onChange={(e) => setMax(e.target.value)}
          aria-label="Idade máxima"
          className={`${field} !w-20`}
        />
      </div>
      <label className="block">
        <span className="text-sm font-semibold">Sobre você</span>
        <textarea
          value={about}
          onChange={(e) => setAbout(e.target.value)}
          maxLength={300}
          rows={3}
          placeholder="Que maratona você faria no primeiro encontro?"
          className={`mt-2 ${field}`}
        />
      </label>
      <label className="flex items-center justify-between gap-3 text-sm">
        <span className="font-semibold">Mostrar meu perfil nesta área</span>
        <input
          type="checkbox"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
          className="h-5 w-5 accent-[var(--color-primary)]"
        />
      </label>
      <button
        disabled={!ready || save.isPending}
        className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
      >
        Salvar
      </button>
      {profile && (
        <div className="flex justify-between text-sm">
          <button type="button" onClick={onDone}>
            Cancelar
          </button>
          <button
            type="button"
            disabled={leave.isPending}
            onClick={() => {
              if (confirm("Sair da área 18+ e apagar seu perfil e suas escolhas nela?"))
                leave.mutate();
            }}
            className="text-destructive"
          >
            Sair da área 18+
          </button>
        </div>
      )}
    </form>
  );
}

function Matches() {
  const { data } = useQuery({ queryKey: ["dating-matches"], queryFn: () => datingMatches() });
  if (!data?.length) return null;
  return (
    <section className={box}>
      <h2 className="font-bold">Interesse dos dois lados</h2>
      <ul className="mt-2 flex gap-4 overflow-x-auto pt-1">
        {data.map((p) => (
          <li key={p.id}>
            <Link
              to="/mensagens/$id"
              params={{ id: p.id }}
              className="flex w-20 flex-col items-center gap-1 text-center text-xs"
            >
              <Avatar name={p.display_name} hue={p.avatar_hue} src={p.avatar_url} size={56} />
              <b className="w-full truncate">{p.display_name}</b>
              Conversar
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Queue() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["dating-queue"],
    queryFn: () => datingQueue(),
    staleTime: 60_000,
  });
  const choose = useMutation({
    mutationFn: (v: { c: DatingCard; liked: boolean }) =>
      chooseDating({ data: { userId: v.c.person.id, liked: v.liked } }),
    onSuccess: ({ match }, { c, liked }) => {
      qc.setQueryData<DatingCard[]>(["dating-queue"], (old) =>
        old?.filter((x) => x.person.id !== c.person.id),
      );
      if (match) {
        toast.success(`${c.person.display_name} também se interessou por você!`);
        void qc.invalidateQueries({ queryKey: ["dating-matches"] });
      } else if (liked) toast("Se for dos dois lados, vocês já podem conversar.");
    },
    onError: (e) => toast.error(e.message),
  });
  if (isLoading)
    return <p className="mt-6 text-center text-sm text-muted-foreground">Procurando pessoas…</p>;
  const c = data?.[0];
  if (!c)
    return (
      <p className={`${box} text-center text-sm text-muted-foreground`}>
        Ninguém novo por enquanto. Volte mais tarde!
      </p>
    );
  return (
    <article className={box}>
      <div className="flex items-start gap-3">
        <Avatar
          name={c.person.display_name}
          hue={c.person.avatar_hue}
          src={c.person.avatar_url}
          size={72}
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold">
            {c.person.display_name}, {c.age}
          </h2>
          <p className="text-sm text-muted-foreground">
            @{c.person.username} · {GENDER[c.gender]}
          </p>
        </div>
        <PersonActions p={c.person} message={false} />
      </div>
      {(c.about || c.person.bio) && (
        <p className="mt-4 whitespace-pre-wrap break-words text-sm">{c.about || c.person.bio}</p>
      )}
      {(c.commonTitles.length > 0 || c.commonGenres.length > 0) && (
        <p className="mt-4 rounded-lg bg-accent px-3 py-2 text-sm">
          Em comum: {[...c.commonTitles.slice(0, 5), ...c.commonGenres.slice(0, 4)].join(", ")}
        </p>
      )}
      <div className="mt-5 flex justify-center gap-6">
        <button
          type="button"
          disabled={choose.isPending}
          onClick={() => choose.mutate({ c, liked: false })}
          aria-label="Passar"
          className="grid h-14 w-14 place-items-center rounded-full border border-border disabled:opacity-60"
        >
          <X />
        </button>
        <button
          type="button"
          disabled={choose.isPending}
          onClick={() => choose.mutate({ c, liked: true })}
          aria-label="Tenho interesse"
          className="grid h-14 w-14 place-items-center rounded-full bg-brand text-primary-foreground disabled:opacity-60"
        >
          <Heart />
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        A pessoa só fica sabendo se o interesse for dos dois lados.
      </p>
    </article>
  );
}
