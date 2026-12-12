import { useCallback, useEffect, useState } from "react";

type Result = { data: unknown; error: { message: string } | null };

/** Загрузка списка и выполнение изменения с перечитыванием. load должен быть стабильной функцией. */
export function useRows<Row>(load: () => PromiseLike<Result>) {
  const [rows, setRows] = useState<Row[]>();
  const [message, setMessage] = useState("");

  const show = useCallback(({ data, error }: Result) => {
    if (error) setMessage(`Ошибка: ${error.message}`);
    else setRows(data as Row[]);
  }, []);

  useEffect(() => {
    void load().then(show);
  }, [load, show]);

  async function run(action: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await action;
    setMessage(error ? `Ошибка: ${error.message}` : "Сохранено");
    show(await load());
  }

  return { rows, message, run, reload: () => load().then(show) };
}
