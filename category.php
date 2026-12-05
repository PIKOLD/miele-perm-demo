<?php
/* Страница раздела каталога для поисковиков: товары, цены и наличие сразу в HTML.
   Дальше страницу оживляет тот же скрипт, что и на главной. */
declare(strict_types=1);
require __DIR__ . '/api/seo.php';

$state = seo_state();
if ($state === null) {
    http_response_code(503);
    exit('Каталог временно недоступен');
}
$category = (string)($_GET['cat'] ?? '');
if (!in_array($category, seo_cats($state), true)) {
    http_response_code(404);
    exit('Раздел не найден');
}
$items = array_values(array_filter(seo_visible($state), function ($p) use ($category) {
    return ($p['category'] ?? '') === $category || in_array($category, $p['also'] ?? [], true);
}));
usort($items, function ($a, $b) {
    return (is_numeric($a['price'] ?? null) ? $a['price'] : INF) <=> (is_numeric($b['price'] ?? null) ? $b['price'] : INF);
});

$name = $category . ' Miele в Перми';
$url = seo_cat_url($category);
$cards = '';
$list = [];
$min = null;
$inStock = 0;
foreach ($items as $i => $p) {
    [$avail] = seo_avail($p);
    if (($p['stock'] ?? 0) > 0) $inStock++;
    if (is_numeric($p['price'] ?? null)) $min = $min === null ? $p['price'] : min($min, $p['price']);
    $cards .= '<a class="card" href="product.html?id=' . rawurlencode((string)$p['id']) . '"><div class="card__pic"><img loading="lazy" alt="' . seo_esc($p['title']) . '" src="' . seo_esc($p['images'][0] ?? '') . '"></div><div class="card__body"><b>' . seo_esc($p['title']) . '</b><p>' . $avail . ' · ' . seo_price($p) . '</p></div></a>';
    $list[] = ['@type' => 'ListItem', 'position' => $i + 1, 'url' => seo_product_url($p), 'name' => $p['title']];
}
$n = count($items);
$desc = $n
    ? $name . ': ' . $n . ' ' . mp_plural($n, 'модель', 'модели', 'моделей') . ($min !== null ? ' от ' . number_format((float)$min, 0, ',', ' ') . ' ₽' : '') . ($inStock ? ', ' . $inStock . ' в наличии' : '') . '. Фирменный шоурум Miele на Сибирской, 61 — доставка и установка, под заказ от 5 дней.'
    : $name . ' под заказ: подберём модель и привезём от 5 дней. Фирменный шоурум Miele на Сибирской, 61.';

$ld = seo_ld(seo_crumbs([['Miele Пермь', SEO_BASE], [$category, $url]]))
    . ($list ? seo_ld(['@context' => 'https://schema.org', '@type' => 'ItemList', 'name' => $name, 'itemListElement' => $list]) : '');

$html = (string)file_get_contents(__DIR__ . '/index.html');
$html = seo_head($html, $name . ' — цены и наличие в шоуруме', $desc, $url, $items[0]['images'][0] ?? '', $ld);
$html = preg_replace('~<h1>.*?</h1>~s', '<h1>' . seo_esc($name) . '</h1>', $html, 1);
$html = preg_replace('~<div class="folders" id="folders">.*?</div>~s', '<div class="folders" id="folders" hidden></div>', $html, 1);
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
echo str_replace(
    ['id="cat-title">Каталог', 'id="grid" aria-live="polite" hidden></div>'],
    ['id="cat-title">' . seo_esc($category), 'id="grid" aria-live="polite">' . ($cards ?: '<p>' . seo_esc($desc) . '</p>') . '</div>'],
    $html
);

function mp_plural(int $n, string $one, string $few, string $many): string {
    $m10 = $n % 10; $m100 = $n % 100;
    if ($m10 === 1 && $m100 !== 11) return $one;
    if ($m10 >= 2 && $m10 <= 4 && ($m100 < 10 || $m100 >= 20)) return $few;
    return $many;
}
