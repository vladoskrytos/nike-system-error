import '../styles/preview.css'

export function Preview({ supported }: { supported: boolean }) {
  return (
    <section className="preview" aria-label="Nike System Error">
      <div lang="en">Object_001 / Air Max Plus</div>
      <h2 lang="en">Beyond the Ordinary.</h2>
      <img
        src={import.meta.env.BASE_URL + 'preview.webp'}
        alt="Хромированный Nike Air Max Plus под лучом холодного света"
        width="1366"
        height="1080"
      />
      <p role="status">
        {supported
          ? 'Не удалось открыть 3D-сцену.'
          : 'В этом браузере недоступен WebGL 2.'}{' '}
        Показан статичный кадр.
      </p>
      <a href="./">Повторить загрузку</a>
      <small>Независимый концепт. Проект не связан с Nike.</small>
    </section>
  )
}
