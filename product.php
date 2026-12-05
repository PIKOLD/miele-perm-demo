<?php
/* Карточка товара для поисковиков. Адрес остаётся product.html?id=… — хостинг тихо отдаёт этот файл (см. .htaccess).
   Название, цена, наличие, описание и характеристики сразу в HTML; дальше страницу оживляет assets/js/app.js. */
declare(strict_types=1);
require __DIR__ . '/api/seo.php';

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
$html = (string)file_get_contents(__DIR__ . '/product.html');
$state = seo_state();
if ($state === null) { echo $html; exit; }   // нет данных — отдаём обычную страницу, её соберёт скрипт

$id = (string)($_GET['id'] ?? '');
$p = null;
foreach (seo_visible($state) as $it) { if ((string)$it['id'] === $id) { $p = $it; break; } }
if ($p === null) {
    http_response_code(404);
    echo str_replace('</title>', '</title><meta name="robots" content="noindex">', $html);
    exit;
}

$title = (string)$p['title'];
$cat = (string)($p['category'] ?? '');
$url = seo_product_url($p);
[$avail, $availLd] = seo_avail($p);
$price = seo_price($p);
$imgs = array_values(array_filter($p['images'] ?? [], 'is_string'));
$specs = array_values(array_filter($p['specs'] ?? [], 'is_array'));
$desc = seo_cut($title . ' — ' . mb_strtolower($avail) . ', ' . ($price === 'Цена по запросу' ? 'цена по запросу' : $price) . '. '
    . ($p['description'] ?? '') . '. Фирменный шоурум Miele в Перми, ул. Сибирская, 61: доставка и установка.', 250);

$offer = ['@type' => 'Offer', 'url' => $url, 'priceCurrency' => 'RUB', 'availability' => 'https://schema.org/' . $availLd,
    'itemCondition' => 'https://schema.org/NewCondition', 'seller' => ['@type' => 'Organization', 'name' => 'Miele Пермь']];
if (is_numeric($p['price'] ?? null)) $offer['price'] = (string)(0 + $p['price']);
$prod = ['@context' => 'https://schema.org', '@type' => 'Product', 'name' => $title, 'brand' => ['@type' => 'Brand', 'name' => 'Miele'],
    'category' => $cat, 'url' => $url, 'offers' => $offer];
if ($imgs) $prod['image'] = array_map('seo_abs', array_slice($imgs, 0, 6));
if (!empty($p['description'])) $prod['description'] = (string)$p['description'];
if (!empty($p['model'])) $prod['mpn'] = (string)$p['model'];
if (!empty($p['sku'])) $prod['sku'] = (string)$p['sku'];
$ld = seo_ld($prod) . seo_ld(seo_crumbs([['Miele Пермь', SEO_BASE], [$cat, seo_cat_url($cat)], [$title, $url]]));

$meta = implode(' · ', array_filter([!empty($p['model']) ? 'Модель ' . $p['model'] : '', !empty($p['sku']) ? 'Арт. ' . $p['sku'] : '']));
$body = '<div class="wrap"><nav class="crumbs" aria-label="Навигация"><a href="index.html">Главная</a> / <a href="category.php?cat=' . rawurlencode($cat) . '">' . seo_esc($cat) . '</a> / ' . seo_esc(($p['model'] ?? '') ?: $title) . '</nav>'
    . '<div class="pd"><div class="gal"><div class="gal__main"><img src="' . seo_esc($imgs[0] ?? '') . '" alt="' . seo_esc($title) . '" width="900" height="900"></div></div>'
    . '<div class="pd__info"><p class="eyebrow">' . seo_esc($cat) . '</p><h1>' . seo_esc($title) . '</h1>' . ($meta ? '<p class="pd__meta">' . seo_esc($meta) . '</p>' : '')
    . '<div class="pd__buy"><p><b>' . seo_esc($price) . '</b></p><p>' . seo_esc($avail) . '</p></div>'
    . (!empty($p['features']) ? '<ul class="feat">' . implode('', array_map(function ($f) { return '<li>' . seo_esc($f) . '</li>'; }, array_filter($p['features'], 'is_string'))) . '</ul>' : '')
    . '</div></div></div>'
    . '<section class="sec sec--soft"><div class="wrap pd__more"><div><h2>Описание</h2><p>' . seo_esc($p['description'] ?? '') . '</p></div>'
    . ($specs ? '<div><h2>Характеристики</h2><table class="specs"><tbody>' . implode('', array_map(function ($s) {
        return isset($s[1]) && $s[1] !== '' ? '<tr><th scope="row">' . seo_esc($s[0] ?? '') . '</th><td>' . seo_esc($s[1]) . '</td></tr>' : '<tr><td colspan="2">' . seo_esc($s[0] ?? '') . '</td></tr>';
    }, $specs)) . '</tbody></table></div>' : '')
    . '</div></section>';

$html = seo_head($html, $title . ' — купить в Перми | Miele Пермь', $desc, $url, $imgs[0] ?? '', $ld);
echo str_replace('<div id="product"></div>', '<div id="product">' . $body . '</div>', $html);
