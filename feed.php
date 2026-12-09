<?php
/* Товарный фид (YML) для Яндекса: Вебмастер → «Товары и цены». Отдаётся по адресу /yml.xml (см. .htaccess).
   Собирается из того же каталога, что владелец правит в кабинете, поэтому цены и наличие в поиске обновляются сами.
   Товары без цены в фид не попадают: Яндекс их не принимает. */
declare(strict_types=1);
require __DIR__ . '/api/seo.php';

function yml($v): string { return htmlspecialchars((string)$v, ENT_XML1 | ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: no-cache');
$state = seo_state();
$cats = seo_cats($state);
$catId = array_flip($cats);
$date = (new DateTimeImmutable('now', new DateTimeZone('Asia/Yekaterinburg')))->format('Y-m-d\TH:iP');

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<yml_catalog date="' . $date . '">' . "\n<shop>\n";
echo "<name>Miele Пермь</name>\n<company>ООО «ВАТЕКС»</company>\n<url>" . SEO_BASE . "</url>\n";
echo "<currencies><currency id=\"RUR\" rate=\"1\"/></currencies>\n<categories>\n";
foreach ($cats as $i => $c) echo '<category id="' . ($i + 1) . '">' . yml($c) . "</category>\n";
echo "</categories>\n<offers>\n";

if ($state !== null) {
    foreach (seo_visible($state) as $p) {
        if (!is_numeric($p['price'] ?? null) || (float)$p['price'] <= 0) continue;
        $cat = (string)($p['category'] ?? '');
        if (!isset($catId[$cat])) continue;
        $id = substr(preg_replace('~[^A-Za-z0-9]~', '', (string)$p['id']), 0, 20);
        if ($id === '') continue;
        [, $availLd] = seo_avail($p);
        $price = (int)round((float)$p['price']);
        $old = is_numeric($p['oldPrice'] ?? null) ? (int)round((float)$p['oldPrice']) : 0;
        $imgs = array_slice(array_values(array_filter($p['images'] ?? [], 'is_string')), 0, 10);
        $specs = array_values(array_filter($p['specs'] ?? [], 'is_array'));

        echo '<offer id="' . yml($id) . '" available="' . ($availLd === 'OutOfStock' ? 'false' : 'true') . '">';
        echo '<url>' . yml(seo_product_url($p)) . '</url>';
        echo '<price>' . $price . '</price>';
        if ($old > $price) echo '<oldprice>' . $old . '</oldprice>';
        echo '<currencyId>RUR</currencyId><categoryId>' . ($catId[$cat] + 1) . '</categoryId>';
        foreach ($imgs as $src) echo '<picture>' . yml(seo_abs($src)) . '</picture>';
        echo '<delivery>true</delivery><pickup>true</pickup><store>true</store>';
        echo '<name>' . yml($p['title']) . '</name><vendor>Miele</vendor>';
        if (!empty($p['model'])) echo '<model>' . yml($p['model']) . '</model>';
        if (!empty($p['sku'])) echo '<vendorCode>' . yml($p['sku']) . '</vendorCode>';
        if (!empty($p['description'])) echo '<description>' . yml(seo_cut((string)$p['description'], 3000)) . '</description>';
        echo '<sales_notes>' . yml($availLd === 'InStock' ? 'В наличии в шоуруме на Сибирской, 61' : 'Под заказ, доставка и установка') . '</sales_notes>';
        echo '<manufacturer_warranty>true</manufacturer_warranty>';
        foreach ($specs as $s) {
            if (isset($s[0], $s[1]) && $s[0] !== '' && $s[1] !== '') echo '<param name="' . yml(seo_cut((string)$s[0], 100)) . '">' . yml(seo_cut((string)$s[1], 200)) . '</param>';
        }
        echo "</offer>\n";
    }
}
echo "</offers>\n</shop>\n</yml_catalog>\n";
