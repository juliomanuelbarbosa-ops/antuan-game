src=open('src/game.html',encoding='utf-8').read()
open('www/index.html','w',encoding='utf-8').write('<!DOCTYPE html>\n<html lang="es">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n</head>\n<body>\n'+src+'</body>\n</html>\n')
