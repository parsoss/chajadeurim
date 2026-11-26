export default function NotFound() {
  return (
    <div className="status-shell container-shell not-found-shell">
      <h1 className="not-found-title">페이지를 찾을 수 없습니다</h1>
      <div className="not-found-video">
        <iframe
          src="https://www.youtube-nocookie.com/embed/TLmRZQgXmEk?start=9&autoplay=1&mute=1&playsinline=1&rel=0"
          title="404 페이지 영상"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    </div>
  );
}
