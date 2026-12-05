<?php
/* Общие функции для страниц, которые видят поисковики (category.php, product.php, sitemap.php).
   Данные берутся из того же каталога, что редактирует владелец в кабинете. */
declare(strict_types=1);
require_once __DIR__ . '/lib.php';

const SEO_BASE = 'https://miele-perm.ru/';
const SEO_CATS = ['Стиральные машины', 'Сушильные машины', 'Варочные поверхности', 'Духовые шкафы', 'Микроволновые печи', 'Вытяжки', 'Посудомоечные машины', 'Кофемашины', 'Гладильные системы', 'Пылесосы', 'Бытовая химия', 'Аксессуары', 'Сувенирная продукция', 'Распродажа выставочных образцов'];

function seo_esc($v): string { return htmlspecialchars((string)$v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

function seo_state(): ?array {
    $st = mp_read('state', null);
    return is_array($st) && isset($st['products']) && is_array($st['products']) ? $st : null;
}

/* Разделы каталога в том порядке, что задан в кабинете */
function seo_cats(?array $st): array {
    $c = $st['settings']['cats'] ?? null;
    return is_array($c) && $c ? array_values(array_filter($c, 'is_string')) : SEO_CATS;
}

/* Акция закончилась — показываем обычную цену (так же, как на сайте) */
function seo_fix(array $p): array {
    $today = (new DateTimeImmutable('now', new DateTimeZone('Asia/Yekaterinburg')))->format('Y-m-d');
    if (!empty($p['saleUntil']) && $today > $p['saleUntil'] && is_numeric($p['oldPrice'] ?? null)) $p['price'] = $p['oldPrice'];
    return $p;
}

function seo_visible(array $st): array {
    return array_values(array_map('seo_fix', array_filter($st['products'], function ($p) {
        return is_array($p) && ($p['visible'] ?? true) !== false && !empty($p['id']);
    })));
}

function seo_price($p): string {
    return is_numeric($p['price'] ?? null) ? number_format((float)$p['price'], 0, ',', ' ') . ' ₽' : 'Цена по запросу';
}

/* [текст для людей, значение для schema.org] */
function seo_avail(array $p): array {
    if (($p['stock'] ?? 0) > 0) return ['В наличии', 'InStock'];
    if (!empty($p['supply'])) return ['Ожидается поставка', 'PreOrder'];
    if ($p['orderable'] ?? true) return ['Под заказ', 'PreOrder'];
    return ['Нет в наличии', 'OutOfStock'];
}

function seo_abs(string $src): string {
    return preg_match('~^https?://~', $src) ? $src : SEO_BASE . ltrim($src, '/');
}

function seo_product_url(array $p): string { return SEO_BASE . 'product.html?id=' . rawurlencode((string)$p['id']); }
function seo_cat_url(string $c): string { return SEO_BASE . 'category.php?cat=' . rawurlencode($c); }

function seo_cut(string $s, int $n): string {
    $s = trim(preg_replace('~\s+~u', ' ', $s));
    return mb_strlen($s) > $n ? rtrim(mb_substr($s, 0, $n - 1)) . '…' : $s;
}

function seo_ld(array $data): string {
    return '<script type="application/ld+json">' . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) . '</script>';
}

function seo_crumbs(array $items): array {
    $list = [];
    foreach ($items as $i => [$name, $url]) $list[] = ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $name, 'item' => $url];
    return ['@context' => 'https://schema.org', '@type' => 'BreadcrumbList', 'itemListElement' => $list];
}

/* Заголовок, описание, адрес страницы и разметка для соцсетей в шаблоне страницы */
function seo_head(string $html, string $title, string $desc, string $url, string $image, string $extra): string {
    $html = preg_replace('~<title>.*?</title>~s', '<title>' . seo_esc($title) . '</title>', $html, 1);
    $meta = '<meta name="description" content="' . seo_esc($desc) . '">';
    $html = preg_match('~<meta name="description"[^>]*>~', $html)
        ? preg_replace('~<meta name="description"[^>]*>~', $meta, $html, 1)
        : str_replace('</title>', '</title>' . "\n" . $meta, $html);
    $canon = '<link rel="canonical" href="' . seo_esc($url) . '">';
    $html = preg_match('~<link rel="canonical"[^>]*>~', $html)
        ? preg_replace('~<link rel="canonical"[^>]*>~', $canon, $html, 1)
        : str_replace($meta, $meta . "\n" . $canon, $html);
    $html = preg_replace('~<meta property="og:[^>]*>\s*~', '', $html);
    $og = '<meta property="og:type" content="website"><meta property="og:site_name" content="Miele Пермь"><meta property="og:locale" content="ru_RU">'
        . '<meta property="og:title" content="' . seo_esc($title) . '"><meta property="og:description" content="' . seo_esc($desc) . '">'
        . '<meta property="og:url" content="' . seo_esc($url) . '">' . ($image ? '<meta property="og:image" content="' . seo_esc(seo_abs($image)) . '">' : '');
    $html = preg_replace('~<script type="application/ld\+json">.*?</script>\s*~s', '', $html);
    return str_replace('</head>', $og . "\n" . $extra . "\n</head>", $html);
}
