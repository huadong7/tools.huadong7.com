/*
 * Shared shell for all toolbox pages: header, footer, and registry-driven homepage.
 * Pages only need to include this script; home page additionally needs tools-registry.js.
 */
(function (global) {
  'use strict';

  var doc = global.document;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderHeader(activeTool, homeHref) {
    var host = doc.querySelector('[data-site-header]');
    if (!host) return;
    host.innerHTML =
      '<header class="site-header"><div class="header-inner">' +
      '<a class="brand" href="' + escapeHtml(homeHref) + '">' +
      '<span class="brand-mark">d</span>' +
      '<span>dong的工具箱<span class="brand-sub">tools.huadong7.com</span></span>' +
      '</a>' +
      '<nav class="nav">' +
      '<a href="' + escapeHtml(homeHref) + '"' + (activeTool ? '' : ' class="active"') + '>首页</a>' +
      (activeTool ? '<a href="#" class="active">' + escapeHtml(activeTool) + '</a>' : '') +
      '</nav></div></header>';
  }

  function renderFooter() {
    var host = doc.querySelector('[data-site-footer]');
    if (!host) return;
    host.innerHTML =
      '<footer class="site-footer">dong的工具箱 - 所有计算均在浏览器本地完成，数据不会上传到服务器</footer>';
  }

  function cardHtml(tool) {
    var body =
      '<div class="card-head">' +
        '<span class="card-title">' + escapeHtml(tool.name) + '</span>' +
        '<span class="badge ' + (tool.status === 'ready' ? 'ok' : 'soon') + '">' +
          (tool.status === 'ready' ? '可用' : '规划中') +
        '</span>' +
      '</div>' +
      '<div class="card-desc">' + escapeHtml(tool.description) + '</div>' +
      '<div class="card-foot"><span>' + escapeHtml(tool.category) + '</span>' +
      '<span>' + (tool.tags || []).map(escapeHtml).join(' · ') + '</span></div>';

    if (tool.status === 'ready' && tool.href) {
      return '<a class="card" href="' + escapeHtml(tool.href) + '">' + body + '</a>';
    }
    return '<div class="card disabled">' + body + '</div>';
  }

  function renderHome() {
    var grid = doc.getElementById('tool-grid');
    if (!grid) return;

    var registry = global.TOOLS_REGISTRY || [];
    var searchInput = doc.getElementById('tool-search');
    var chips = Array.prototype.slice.call(doc.querySelectorAll('.chip[data-category]'));
    var currentCategory = '全部';
    var keyword = '';

    function render() {
      var list = registry.filter(function (tool) {
        var categoryMatch = currentCategory === '全部' || tool.category === currentCategory;
        var haystack = (tool.name + ' ' + tool.description + ' ' +
          (tool.tags || []).join(' ') + ' ' + tool.category).toLowerCase();
        return categoryMatch && haystack.indexOf(keyword.toLowerCase()) !== -1;
      });
      if (!list.length) {
        grid.innerHTML = '<div class="empty">没有匹配的工具</div>';
        return;
      }
      grid.innerHTML = list.map(cardHtml).join('');
    }

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        keyword = this.value.trim();
        render();
      });
    }
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chips.forEach(function (c) { c.classList.remove('active'); });
        chip.classList.add('active');
        currentCategory = chip.getAttribute('data-category');
        render();
      });
    });

    render();
  }

  function init() {
    var headerHost = doc.querySelector('[data-site-header]');
    var activeTool = headerHost ? headerHost.getAttribute('data-active') : '';
    var homeHref = activeTool ? '../../' : './';
    renderHeader(activeTool, homeHref);
    renderFooter();
    renderHome();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.SiteUI = { escapeHtml: escapeHtml };
})(typeof window !== 'undefined' ? window : globalThis);
