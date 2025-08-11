<?php
header('Content-Type: application/json; charset=utf-8');

if (!isset($_GET['tarih'])) {
    echo json_encode(['error' => 'Tarih parametresi gönderilmedi']);
    exit;
}

$tarih = $_GET['tarih'];
$date = date_create($tarih);
$gun = date_format($date, "d");
$ay = date_format($date, "m");
$yil = date_format($date, "Y");

// TCMB formatına göre dosya yolu
$url = "https://www.tcmb.gov.tr/kurlar/{$yil}{$ay}/{$gun}{$ay}{$yil}.xml";

$headers = @get_headers($url);
if ($headers && strpos($headers[0], '200') !== false) {

    $xml = simplexml_load_file($url);
    $result = [];

    foreach ($xml->Currency as $kur) {
        $kod = (string)$kur['Kod'];
        $result[$kod] = [
            'isim' => (string)$kur->Isim,
            'alis' => floatval(str_replace(',', '.', $kur->ForexBuying)),
            'satis' => floatval(str_replace(',', '.', $kur->ForexSelling))
        ];
    }
    echo json_encode(['date' => $tarih, 'rates' => $result]);
} else {
    echo json_encode(['error' => 'Veri bulunamadı']);
}
?>
