// Generator review is per paint identity. The personal catalog's
// approval switch cannot clear a failed crop, a stale fit or a retired view.
// Only enforce this on new work. Loading a document never mutates its parts.
const reviewed = new Map([
  ['bend-pipe','9bbd882a23fde7a0801613f27f8f5a076ad5dff3fe3d43980b02c5f707358a20'],
  ['board-door','b675a28be61655e5e24511ff3ec1312a0f7c5ff83235fe0336d00492669ca2df'],
  ['boards','5ad37d68886da626a94db9c1228102297f3f9efc784bed5066e037830616cabf'],
  ['boards-end','79d67ebad4ddfdc158541bf0e91b9cc35c2d70b25ffa25a8c5c46a43ff2e0b5c'],
  ['braced','3273b2b804c5d17e1074a46c4dda057b90cf1458929daf08f021688a22b68366'],
  ['cast-end','7741fde7d086b9d97b5247b571ec3e7be047bdc214351c3fe871b0b272112b92'],
  ['cement','6b4434d4f407ccb2b7de83d7a0599df100aaf39920b0a95b40da509cd5745982'],
  ['cistern','47ace131c2c0a52bb6890bcc79cf886a5d6ca91eebf1ea59cbd03ff51463c02d'],
  ['dark-loess','5c9c301e46c65de9fd9bc4063076f6a510c28c9028fbc8d4f8b375337ccabb92'],
  ['dark-wood','0587cff0c4803a61fa9fd7bde18e1c784bbd27a95e1058e096a206d08e1620a0'],
  ['door-return','6493b66a88178b311ebf9938a673d612a95c2ccea6db4cc06042fe5730ab1251'],
  ['dried-corn','84ef284d8fb88dcb296a8f86ac0813c7e18ebaf06e7167ae7d4735d9e591ef01'],
  ['frame','6942a1d0de9c8cec977a1fd81ac63318be9d3109579f94af0a3808ce4b9a7129'],
  ['green-locker','fdb039b5f1273c2ad0391a13bcad0a52edcc5ebf729beadc31944c0b6bfc8261'],
  ['inside-door','af6ab72de1a41966dc652ecefcb429dc3b004e437d786cea351f0d2ed0b55676'],
  ['iron-grate','ff3c67a90dd7eaaa3305aa59bb0b28325bd29a0516ad6e76da8afe81ed444140'],
  ['lattice','5204c01e20b586133072fdd77f8c4f854ae49ac84266d988b2e3c9b898fd9825'],
  ['loam','0269c6d488e552c25436f609d687fc6af66efc201246e4e5b6df67517374f26e'],
  ['metal-roof','a03fd3f78eaf87defc93e0205db96fb9b79b5836c0c356c4253fb25ab0311b95'],
  ['narrow-bed-and-pillow','2e275e936ab0e0550d5b3cf0cb48c60b280876c39b798bb01de9d01c0368eca6'],
  ['oak-dining-table','e2af72dcd4085e87a2f21debed50e8d1c95febb731a51ef8141c14c83eecda26'],
  ['office','9ff4a4a7725f2e4ce939677c33dc26974e902f1133f75dee3d4a5252263920b7'],
  ['old-threshing-floor','35252f7a0e4d289c06c71af2c7ce1aed9237c64a9f13a37288aa47178936f208'],
  ['open-frame','ab5033874e40f9aa4ad29aaac5a03207642d591f3f640633f2ba52f08b36aa48'],
  ['pine-roof','d527c214575e35bcdd4b56f4dc2f9ab98d0bb200b527bb76876ebbefca910bb6'],
  ['red-tiles','ab0a2f459362352d29652606f21f33987e8b691ee9e1ccc4b34b2c67fb2125dd'],
  ['rib','5711e69e78fc75e62c3f50cfb13eed6fdf05fcc82d19774bda479f12edf95149'],
  ['roller','db90ec1805df3ae274ac69e70a0b805511410cbc40809851626ad8ad991d0d3f'],
  ['rotary-pump','99212f818f57eb6d4f12e83f3dc3f4a958b1e42747cb06af893b18a85e967707'],
  ['round-rail','6aeb1879d8bb581a7da2b1919858d557ae2d6aff9e13eccae4b974c3817d187b'],
  ['rust','55c78828eec042195039ed2cebedf81545613b2f2f0404da7756cdf790d40cac'],
  ['scrap','eefe023bf774b48ad5555db27522ea0edf983dd4d5fbb75f6b6112985f7cbb3c'],
  ['shingles','336bc8d146e07e3888e21f7e17dc492079c4a9e7adeaf1a02a6e0aa45d7d225b'],
  ['split-corral','9ab055e3fdc7082567f8332d1fd41364486f15e0aca40c8f7ad79566e385b977'],
  ['staff-door-u','95fe95ed52a327a5189eb75c37e7e94b1816feb11dc7bfa5ed0ad7ce6f2ed802'],
  ['staff-door-v','1359864fa15c1fb4dc0c91778a55a1f94dd411d26d822cbeb6efaa81b7e3dc22'],
  ['steel-chair','fe3598881018227cdb3b878e21e950af39e8cdff15a36b55059bb2773c79e440'],
  ['steel-line','e8900c57031a002ad038c653868bee9cb072153d01bf86acea824f4c50aa5ba1'],
  ['stonework','0b5c162ab01e2802bf46b46aad6b98506a6ea381918e64d4caea3fe1fb9ff8b4'],
  ['table','1d4304a470fba01e43a9e706faa0b7768a449db87fc8322c88d35f5bebf41863'],
  ['thin-sweetcorn','51ac9362c9cdb37ffe1ad92fa80c67dc720d2b8b85b22a7ebb527a607ab69bd1'],
  ['tin','e4802c8275c86f76e5f2f384eb6cb7e0af7c3eec05b222680c4a55749d900014']
])

export function requireReviewed(p){
  if(!p||p.legacyIssue||p.fitIssue||!reviewed.has(p.id)||reviewed.get(p.id)!==p.rgbaSHA256){
    const detail=p?.id==='cistern'?'Install the repaired tank overlay or choose a different purpose.':'Review the source and replacement together.'
    throw Error('Cannot generate with '+(p?.id||'a missing part')+'. '+detail)
  }
}
