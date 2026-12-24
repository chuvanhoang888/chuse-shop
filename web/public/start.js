// For about a minute after an update the network can still hand out some old files among the new ones. The app then fails before
// its first line runs, so this plain script, which needs none of those files, waits and loads the page again.
(() => {
  const WAIT = [3, 6, 10, 15, 20, 30], K = 'chuse.again'; let up = false, timer = 0;
  window.chuseUp = () => { up = true; clearTimeout(timer); try { sessionStorage.removeItem(K); } catch { /* private mode */ } }; // called by app.js
  addEventListener('error', e => {
    const t = e.target; if (up || timer || (t !== window && t.tagName !== 'SCRIPT')) return; // a missing picture is no reason to start over
    let n = WAIT.length; try { n = +sessionStorage.getItem(K) || 0; sessionStorage.setItem(K, n + 1); } catch { n = WAIT.length; /* cannot count, so never loop */ }
    const p = document.querySelector('#main .loading'), more = n < WAIT.length; if (!more) try { sessionStorage.removeItem(K); } catch { /* private mode */ }
    if (p) p.textContent = more ? 'Chuse đang cập nhật, chờ chút xíu nhé…' : 'Chưa vào được Chuse. Kiểm tra mạng rồi thử lại nhé.';
    if (more) timer = setTimeout(() => location.reload(), WAIT[n] * 1000);
    else if (p) { const b = document.createElement('button'); b.className = 'pill dark'; b.textContent = 'Tải lại'; b.onclick = () => location.reload(); p.after(b); timer = -1; }
  }, true);
})();
