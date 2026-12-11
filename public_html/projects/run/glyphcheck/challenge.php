<?php
declare(strict_types=1);

const GLYPH_TTL = 180;

function makeAnswer(): string
{
    $groups = ['ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz', '0123456789'];
    $pool = implode('', $groups);
    $chars = [];
    foreach ($groups as $group) {
        $chars[] = $group[random_int(0, strlen($group) - 1)];
    }
    while (count($chars) < 6) {
        $chars[] = $pool[random_int(0, strlen($pool) - 1)];
    }
    for ($i = count($chars) - 1; $i > 0; --$i) {
        $j = random_int(0, $i);
        [$chars[$i], $chars[$j]] = [$chars[$j], $chars[$i]];
    }
    return implode('', $chars);
}

// Each row describes five ink positions, read from left to right.
function glyphRows(): array
{
    return [
        'A'=>[14,17,17,31,17,17,17], 'B'=>[30,17,17,30,17,17,30],
        'C'=>[14,17,16,16,16,17,14], 'D'=>[30,17,17,17,17,17,30],
        'E'=>[31,16,16,30,16,16,31], 'F'=>[31,16,16,30,16,16,16],
        'G'=>[14,17,16,23,17,17,15], 'H'=>[17,17,17,31,17,17,17],
        'I'=>[31,4,4,4,4,4,31], 'J'=>[7,2,2,2,2,18,12],
        'K'=>[17,18,20,24,20,18,17], 'L'=>[16,16,16,16,16,16,31],
        'M'=>[17,27,21,21,17,17,17], 'N'=>[17,25,25,21,19,19,17],
        'O'=>[14,17,17,17,17,17,14], 'P'=>[30,17,17,30,16,16,16],
        'Q'=>[14,17,17,17,21,18,13], 'R'=>[30,17,17,30,20,18,17],
        'S'=>[15,16,16,14,1,1,30], 'T'=>[31,4,4,4,4,4,4],
        'U'=>[17,17,17,17,17,17,14], 'V'=>[17,17,17,17,17,10,4],
        'W'=>[17,17,17,21,21,21,10], 'X'=>[17,17,10,4,10,17,17],
        'Y'=>[17,17,10,4,4,4,4], 'Z'=>[31,1,2,4,8,16,31],
        'a'=>[0,0,14,1,15,17,15], 'b'=>[16,16,22,25,17,17,30],
        'c'=>[0,0,14,17,16,17,14], 'd'=>[1,1,13,19,17,17,15],
        'e'=>[0,0,14,17,31,16,14], 'f'=>[6,9,8,28,8,8,8],
        'g'=>[0,0,15,17,17,15,1,14], 'h'=>[16,16,22,25,17,17,17],
        'i'=>[4,0,12,4,4,4,14], 'j'=>[2,0,6,2,2,2,18,12],
        'k'=>[16,16,18,20,24,20,18], 'l'=>[12,4,4,4,4,4,6],
        'm'=>[0,0,26,21,21,21,21], 'n'=>[0,0,22,25,17,17,17],
        'o'=>[0,0,14,17,17,17,14], 'p'=>[0,0,30,17,17,30,16,16],
        'q'=>[0,0,15,17,17,15,1,1], 'r'=>[0,0,22,25,16,16,16],
        's'=>[0,0,15,16,14,1,30], 't'=>[8,8,28,8,8,9,6],
        'u'=>[0,0,17,17,17,19,13], 'v'=>[0,0,17,17,17,10,4],
        'w'=>[0,0,17,17,21,21,10], 'x'=>[0,0,17,10,4,10,17],
        'y'=>[0,0,17,17,17,15,1,14], 'z'=>[0,0,31,2,4,8,31],
        '0'=>[14,17,19,21,25,17,14], '1'=>[4,12,20,4,4,4,14],
        '2'=>[14,17,1,2,4,8,31], '3'=>[30,1,1,14,1,1,30],
        '4'=>[2,6,10,18,31,2,2], '5'=>[31,16,16,30,1,1,30],
        '6'=>[6,8,16,30,17,17,14], '7'=>[31,1,2,4,8,8,8],
        '8'=>[14,17,17,14,17,17,14], '9'=>[14,17,17,15,1,2,12],
    ];
}

function renderChallenge(string $answer): string
{
    $font = glyphRows();
    $image = imagecreatetruecolor(480, 146);
    $paper = imagecolorallocate($image, 223, 235, 208);
    $grid = imagecolorallocate($image, 183, 202, 170);
    $grain = imagecolorallocate($image, 158, 181, 153);
    imagefill($image, 0, 0, $paper);
    for ($y = 5; $y < 146; $y += 9) {
        for ($x = 5; $x < 480; $x += 9) {
            imagesetpixel($image, $x, $y, $grid);
        }
    }
    for ($i = 0; $i < 190; $i++) {
        imagefilledellipse($image, random_int(0,479), random_int(0,145), 2, 2, $grain);
    }
    $ink = imagecolorallocate($image, 33, 59, 48);
    foreach (str_split($answer) as $index => $char) {
        $originX = 41 + $index * 70 + random_int(-3, 3);
        $originY = 36 + random_int(-4, 4);
        $angle = deg2rad(random_int(-6, 6));
        foreach ($font[$char] as $row => $bits) {
            for ($col = 0; $col < 5; ++$col) {
                if (($bits & (16 >> $col)) === 0) continue;
                $points = [];
                foreach ([[0,0],[1,0],[1,1],[0,1]] as [$dx,$dy]) {
                    $x = ($col + $dx) * 9;
                    $y = ($row + $dy) * 10;
                    $points[] = (int) round($originX + $x * cos($angle) - $y * sin($angle));
                    $points[] = (int) round($originY + $x * sin($angle) + $y * cos($angle));
                }
                imagefilledpolygon($image, $points, $ink);
            }
        }
    }
    ob_start();
    imagepng($image);
    return (string) ob_get_clean();
}

function issueChallenge(array &$challenges, int $now): string
{
    foreach ($challenges as $id => $item) {
        if ($item['expires'] <= $now) unset($challenges[$id]);
    }
    while (count($challenges) >= 8) array_shift($challenges);
    $id = bin2hex(random_bytes(16));
    $answer = makeAnswer();
    $challenges[$id] = ['answer'=>$answer, 'png'=>renderChallenge($answer), 'expires'=>$now+GLYPH_TTL];
    return $id;
}

function checkAnswer(array &$challenges, string $id, string $answer, int $now): string
{
    $item = $challenges[$id] ?? null;
    unset($challenges[$id]);
    if ($item === null || $item['expires'] <= $now) return 'expired';
    return hash_equals($item['answer'], $answer) ? 'verified' : 'incorrect';
}
