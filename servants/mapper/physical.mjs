import {contacts} from './contact-prints.mjs'
// Fixed registration of complete, single-view frames. Old sheet cell and
// paired remaster checked against the supplied FRM at turn 0, key 0.
// id, source, view, source size, signed offset, ink, reviewed crop ink,
// reference raster, contact, RGBA identity. No external assets required.
const frames=[
  ["handcart","cart1.frm","u",[72,55],[10,11],[0,0,72,55],[1,0,223,165],[223,166],[0.45,0.8],"9f7061559ccdb5e1a326fafe4d45199922e810308581b43aee3efea0cd95b5ba"],
  ["steri-bin","sstove1.frm","front",[72,82],[20,4],[0,0,72,82],[0,0,210,247],[210,247],[0.5,0.87],"a7c74b9f144088140aae8ae944bf0825c6202f8405a6780935ea44885a3e6bc7"],
  ["black-pot","pot1.frm","front",[18,21],[0,3],[0,0,18,21],[0,1,60,61],[60,62],[0.5,0.87],"45935464d4f55af3c1619d0033b21c0195a36137d962db040ed874f1cb96c159"],
  ["oil","barrel2.frm","fixed",[32,42],[2,4],[0,0,32,42],[0,1,89,131],[89,131],[0.5,0.902],"1b4f88d0561f07b6895ea566d01a6bd57af9c77b4340ee97649788b763f19eca"],
  ["empty-slatted-box","wepnbox.frm","u",[20,14],[0,0],[0,0,20,14],[0,0,76,56],[76,56],[0.5,0.705],"495e60a975c585d052b07fde6d458c9f9e9cad41ff013c25a69440e439a269a9"],
  ["worn-chair","char02.frm","u",[35,39],[-1,12],[0,0,35,39],[0,0,106,122],[106,122],[0.5,0.87],"6f98e86de743d806e86ebc6c5d317d78f38a0c4b31e087e8129dd3eb01dc9659"],
  ["padded","bvs01.frm","u",[27,49],[-1,5],[0,0,27,49],[1,1,83,149],[84,150],[0.5,0.87],"06773143da79ed58dbecbd9d5d22a3c3afe7f788f6223a30d7dde8735c518980"],
  ["bathtub","tub1.frm","v",[82,83],[18,29],[0,0,82,83],[0,0,248,254],[248,254],[0.5,0.71],"110f27d07a55105f2e529bfd22509d7eeaf1ebcdbd9c2875607fc2fefd3d519f"],
  ["heater","mailbx.frm","u",[30,41],[0,5],[0,0,30,41],[0,0,94,130],[94,130],[0.5,0.85],"1cdd68cdaac63cc346c28fafcc3787adf969a93a7d45ff7df4246d0e93fe28f0"],
  ["striped-cot","bed8.frm","u",[92,84],[33,19],[0,0,92,84],[0,0,274,254],[274,254],[0.5,0.78],"bb7f234ffce94584d59dafc9e780d6ff15b19b829ee5be7587f357ebc049a4a4"],
  ["bent-lantern","flamp4.frm","u",[25,79],[2,4],[0,0,25,79],[1,0,69,234],[69,235],[0.5,0.96],"40e2eaf2a5714d4d283bb4b0b5d4e7bf0fbab3aa0ef61e4a0e05ced3697796b1"],
  ["crop","corn1.frm","front",[27,85],[3,3],[0,0,27,85],[1,1,94,252],[95,253],[0.5,0.91],"aa366271f1b65f7f2b740bf7aeb38a97a2093fcb8fafd7e20b1bdcf2c206382a"],
  ["crop-ears","corn7.frm","front",[27,85],[3,3],[0,0,27,85],[1,1,85,254],[86,255],[0.5,0.9],"14018853ce42cfdc15404019a650974bdf4a1dd1cf835a9c1fa163b2d81c1378"],
]
const fittedFrames=[
  // SCALE02 complete old-sheet subjects. Excludes joined runs and partial views.
  ["snag","tree1.frm","fixed",[52,81],[-5,6],[0,0,52,81],[0,0,168,239],[168,239],[0.5,0.94],"7bed00d064f2d70c036a1ced1b56a2821641a42ea2db1d309dec87fe94aefcd2"],
  ["yellow-board","yield2.frm","v",[20,85],[-1,1],[0,0,20,85],[1,1,65,253],[66,254],[0.5,0.95],"862ffee67f71e5ab5d68eafe7e5895cd62ea5990bd07b5e627dcfe325c0eb31a"],
  ["grey-tree","tre1000.frm","front",[60,97],[9,13],[0,0,60,97],[1,1,180,288],[181,289],[0.53,0.936],"210f0b0c2dda08c7ec96d86e8e842ae3b001f2938bc0ce35c96d8ea48bb3e029"],
  ["juniper","tree7.frm","fixed",[69,136],[2,2],[0,0,69,136],[0,0,229,409],[229,409],[0.48,0.962],"e61c15b7d03fcadda9ce6562cbec19fe0b1db8cc67e549078b0b54b776485d6a"],
  ["hand-valve","pap3000.frm","front",[38,100],[8,9],[0,0,38,100],[1,0,117,299],[117,299],[0.5,0.97],"d203dbc38be7f3f0a1fc8e3badf902964bf13f49bb5ba2928173244172e3e88b"],
  ["can-stack","njunk5.frm","u",[70,60],[-2,9],[0,0,70,60],[1,1,204,178],[205,179],[0.5,0.71],"a0f43473a5a7fc7e9d6c35a86048467ec758f228a699a0054bb41c0c1f5b4413"],
  ["radio-u","bvs35.frm","u",[61,72],[-16,3],[0,0,61,72],[0,0,186,217],[186,217],[0.5,0.82],"45ec7bb573977f77378b09347ab15f365d2adb74512d545467e50bc87a211096"],
  ["dried-corn","corn2.frm","s",[27,79],[1,-2],[0,0,27,79],[1,1,91,240],[92,241],[0.5,0.929],"84ef284d8fb88dcb296a8f86ac0813c7e18ebaf06e7167ae7d4735d9e591ef01"],
  ["iron-spout","pbc2000.frm","left",[29,82],[-1,-4],[0,0,29,82],[0,0,90,250],[90,250],[0.57,0.95],"b67144dc70e4d371c3f99893ace7cfec09695ea6df00a26422e360a251dc76c8"],
  ["spout","pbc1000.frm","right",[29,64],[0,-13],[0,0,29,64],[0,1,91,197],[91,197],[0.28,0.95],"e47ebd249c4d4e4054671e18babd7ca373c4198d3f276766f8f0625d3a4615d6"],
  ["comm-box","shipsc23.frm","v",[57,82],[5,11],[0,0,57,82],[0,0,214,308],[214,308],[0.5,0.83],"e7b2ccc59004e6fee2e52b3156c071090f4f34d13355a46c5883de78d1033b60"],
  ["call-bell-standard","shipsc21.frm","s",[14,38],[1,1],[0,0,14,38],[1,0,55,145],[55,145],[0.5,0.935],"9c8975fb8c36531cae94b98e2dfbd76e709558d9c2dd0040cdad14dd44f159d7"],
  ["standpipe-west","pap1000.frm","left",[36,68],[6,2],[0,0,36,68],[0,0,109,208],[109,208],[0.68,0.95],"b610e181dd91695e4e8b2b0e7248187e941864a8f71a97f901c47dadef41863f"],
  ["gauge-post","pac4000.frm","front",[44,103],[10,7],[0,0,44,103],[0,0,133,311],[133,311],[0.5,0.95],"37bf0ac59e6e5b22e46366e5f684286aedeff1036a6fb2690d0b5d296c00da66"],
  ["tapped-barrel","barrel2.frm","s",[32,42],[2,4],[0,0,32,42],[0,0,97,131],[97,131],[0.5,0.857],"da2ecfd969cbe60fa7b0f99379d2e1abba5f3b1b88230c1ad04b4bddffbc0e2d"],
  ["empty-box","coffin03.frm","v",[38,67],[1,5],[0,0,38,67],[0,0,120,209],[120,209],[0.5,0.83],"adf428d0e9f092ac5c23692940200832a43d0b7e93888ed782f976337a264987"],
  ["ore-carrier","minecrt2.frm","u",[83,78],[-1,7],[0,0,83,78],[1,1,254,239],[256,239],[0.5,0.68],"b24447a1d2994f25995210db1d2c4f7f4daca27c283c58d90358a8d0a4922f33"],
  ["black-post","stake07.frm","front",[20,88],[-1,2],[0,0,20,88],[0,0,63,271],[63,271],[0.5,0.84],"8b4dcde5ec29ceec339123935dacf527642b1843686343d51521be4c6f77eedc"],
  ["switchboard","bvs47.frm","u",[61,72],[-16,3],[0,0,61,72],[0,0,185,217],[185,218],[0.5,0.84],"8e20957fd39f83fc2e0c099055160b63e1b87086ceb27560f0b3f9066f2c09cd"],
  ["lounge-chair","chair3.frm","v",[36,45],[1,6],[0,0,36,45],[0,0,103,140],[103,140],[0.5,0.85],"be45608cbd4c7a2796ade7fecb4a1f18e40a09cb31c1e498449a8286b933d390"],
  ["duct-column","column1.frm","front",[40,116],[0,8],[0,0,40,116],[0,0,122,353],[122,353],[0.5,0.92],"d068a41ffb703dd2c89cb63cd45bd169e6a55fb0d7c2c77035aac955b45a1d17"],
  ["monitor-wheel","cathcmp1.frm","u",[41,61],[0,7],[0,0,41,61],[0,0,126,182],[126,182],[0.5,0.86],"a7da7cb76df6a990f6121b30a205f8bbe9814d47dc0d2bf0709a17a55107a0de"],
  ["square-lamp","flamp2.frm","v",[27,80],[2,5],[0,0,27,80],[0,0,86,239],[86,239],[0.39,0.95],"45b448685ec1caa3f1081b901da4c98eb8f74d9253c4f33b594f18b354f50341"],
  ["standpipe","pap2000.frm","right",[35,78],[15,4],[0,0,35,78],[0,0,109,239],[109,239],[0.34,0.95],"efeaac80ec7b2463d53e98b1237f2e0354e856936d6fe0d378523ee9429d9ede"],
  ["metal-step-and-rail","exstr2.frm","v",[55,60],[-11,11],[0,0,55,60],[0,0,170,179],[170,179],[0.5,0.799],"bd0ef05a6f5b226330ad33b9b7b93b485664b8f021ae979a4ec84b4aabe2005a"],
  ["podium","bvs41.frm","u",[54,43],[-6,-54],[0,0,54,43],[0,0,165,130],[165,131],[0.5,0.76],"5ee8ddaeb50e7e4645f22d73afd3aaf2c97c152f665206b1c707e0c698cbbafb"],
  ["full-pump","gaspump4.frm","u",[48,69],[5,7],[0,0,48,69],[1,0,144,211],[144,211],[0.5,0.86],"8246971fe75a34dfe775aaa6ebf89a1fa656dff49d383b5a5e38750b6ab0f6ed"],
  ["hitch","fen9001.frm","u",[13,56],[9,-6],[0,0,13,56],[0,0,45,173],[45,173],[0.5,0.96],"4dd325ac8569a80760ade5851655c852745b5dbd7e10580efc2d7ed2111aee3f"],
  ["bent-pole","stake09.frm","u",[33,96],[3,5],[0,0,33,96],[0,0,102,292],[102,292],[0.42,0.97],"966a75efa8eb946c70d713dc2997f754ffe5d8dd8e3496aa4ae9a805a141376f"],
  ["seat","char01.frm","u",[36,40],[1,12],[0,0,36,40],[0,0,104,121],[104,121],[0.5,0.85],"ee3ff4ee0d5f51d021dca5df4dc9e6bf89c8bc7d1d32dfcdf20e2b32721b206d"],
  ["ground-light","vclight1.frm","front",[28,49],[0,5],[0,0,28,49],[0,0,85,148],[85,148],[0.5,0.9],"f7ad2b2773c5fa3b78845cf56d8477e6aa0e24d6e3984a880a61e8b4c75f3a18"],
  ["soft-drink","cola.frm","u",[42,66],[0,6],[0,0,42,66],[0,0,128,202],[128,202],[0.5,0.92],"4318d86199c1c9d6b774f797b6da4311408b19f536165c02b93e2c7e958f7a1c"],
  ["drinks-machine","outhouse.frm","v",[70,65],[-3,10],[0,0,70,65],[1,0,203,194],[203,194],[0.5,0.7],"e91666dad9b3bea3103d69df7ac465efdbcb7094b0ea1e07a1057547678fb5ce"],
  ["round-well","modhole1.frm","front",[83,66],[9,10],[0,0,83,66],[0,0,248,200],[248,200],[0.5,0.66],"bb409bcf4ddfa6310baeb0837bc5771cd226e9bd94d666daaac7fd9aa3271cfb"],
  ["pink-silage-corn","corn5.frm","s",[34,91],[0,4],[0,0,34,91],[1,1,103,270],[104,271],[0.5,0.903],"67de0450319061e21d1c5171fd7a3d21e67cd56f4b62e692c2338e70a6052581"],
  ["communal-stove","stoveb4.frm","s",[76,70],[0,16],[0,0,76,70],[0,0,283,260],[283,261],[0.5,0.777],"a9102e5a935b09eaf33249de119a45e2c5e2cab3350efa064d51cd7d07838d41"],
  ["court-lamp","stake08.frm","v",[21,81],[0,3],[0,0,21,81],[0,0,64,249],[65,249],[0.32,0.88],"b7f2b7bd3b2c338b5cca8459c96e0b89ed3901a7faacfc79a8fa9196bb71d930"],
  ["work-bench","pue01.frm","u",[74,46],[-14,13],[0,0,74,46],[0,0,224,143],[224,143],[0.5,0.76],"6590e8c9902b155a96c9ba76490cef3afdc90564fa02aa6aa05e1bdd7a2d3632"],
  ["couch","char06.frm","u",[51,43],[-1,6],[0,0,51,43],[0,0,156,134],[156,134],[0.5,0.81],"a3fa0482dad5e80a1ff64bb7662f2163a5848aa203c72992efe8eb231c532567"],
  ["lamp","flamp1.frm","fixed",[25,84],[1,4],[0,0,25,84],[0,0,67,248],[67,248],[0.49,0.965],"beba5c6b775e031423f0c1c1482fbe61bbcdcff159fe3cddd7a06b5f5a5d4b71"],
  ["iron-examination-lamp","flamp6.frm","u",[29,79],[-3,5],[0,0,29,79],[0,0,92,234],[92,234],[0.5,0.935],"273a124bb9515abb3f3aa83f77ac104a2c1f51f9f14632ca78703f52e5f0cd9b"],
  ["timber-post","ca089.frm","front",[13,109],[1,7],[0,0,13,109],[0,1,38,325],[38,325],[0.5,0.985],"4a86543c968dec3489d73fca9e085cdbf5ad7add306c7c4551eaae7e214da58c"],
  ["pot-stove","newsp1.frm","u",[32,50],[1,7],[0,0,32,50],[0,0,94,152],[94,152],[0.5,0.9],"46225e95bc562ddcfbfebca9b6e50aa9d5bbe330178b11ec34ec582106e12c31"],
  ["basin","urinal1.frm","v",[19,43],[-6,-8],[0,0,19,43],[0,0,61,131],[61,131],[0.5,0.9],"fb8bed1ce96591ec9d9d23cee857c879c5c6a90062f189f7496b6ba853900578"],
  ["pilot-valve","shipsc20.frm","v",[43,64],[-7,2],[0,0,43,64],[0,0,163,245],[163,245],[0.5,0.84],"d4977ddbc5731add49023a4cfac9b36b8cbded0c6ac2bc588b05bf35a0054697"],
  ["dead-well","well1.frm","u",[91,93],[-35,17],[0,0,91,93],[1,1,275,279],[275,280],[0.5,0.81],"f5120939256cd58c461d3fefe0ca6bbbc2ed606ac960e88851e310587d24b64c"],
  ["steel-chair","ss111.frm","u",[26,51],[0,5],[0,0,26,51],[1,2,77,148],[78,149],[0.5,0.81],"fe3598881018227cdb3b878e21e950af39e8cdff15a36b55059bb2773c79e440"],
  ["hopper","minect14.frm","u",[76,61],[-4,7],[0,0,76,61],[0,0,231,185],[231,185],[0.5,0.81],"32d74d9e8b7f096b78097f39a869f2e945877939e835d3ffdc8eb0d86831e7ba"],
  ["worktop-u","tempsf04.frm","u",[74,48],[0,13],[0,0,74,48],[1,0,215,148],[216,148],[0.5,0.76],"094e03d0a8b0c26ea801caf868c71df3281b39d3651bfa2c5b8bcf5a4e44375a"],
  ["link-rack","comp5.frm","u",[50,69],[3,-22],[0,0,50,69],[0,0,150,210],[150,210],[0.5,0.84],"47f2ec1f8f86e598a22122744e9c3713a3b70bf5c5442f47ca6f8b0bf8bb52f2"],
  ["office-executive-chair","preschar.frm","u",[40,56],[-1,7],[0,0,40,56],[0,0,154,209],[154,209],[0.5,0.819],"b3dddfbf22f1e2e3a4968c27c811fd00bf809ea902f07c70c9967afc11d2f052"],
  ["lock-shaft","encl46.frm","v",[32,102],[0,5],[0,0,32,102],[0,0,100,304],[100,304],[0.5,0.89],"5208748208bfaaa17ad1859e5bab0bf76a3dd61331d8c9587d4b28614a7bbede"],
  ["yard-lift","fork2.frm","u",[95,104],[-2,22],[0,0,95,104],[1,1,292,308],[293,309],[0.5,0.76],"caf56a8960b1c1cbcec28bfef26b50f45666fd3bb39b7af1d6ac00878183449f"],
  ["peg-post","fen9009.frm","front",[20,56],[6,1],[0,0,20,56],[0,1,62,170],[62,170],[0.5,0.93],"2d6d2a87d2f637d4a87ce4cd0f871627514f9fa8503c706715f9a476ec470fc2"],
  ["kiosk","doorcomp.frm","u",[32,53],[10,-6],[0,0,32,53],[0,0,98,165],[99,165],[0.5,0.93],"e7399a471ad8432e879f58e7cd17c249b0c473f982b74b473946a0da9dbc0b2a"],
  ["well","well2.frm","u",[91,99],[-35,21],[0,0,91,99],[0,1,273,297],[273,297],[0.5,0.85],"ffdf18c6ce586ae1994fb6ca4938fe0e6f3743148f4ee4a1b0c5581d3e71b040"],
  ["iron-well","ladrdwn.frm","front",[74,51],[-1,5],[0,0,74,51],[0,0,224,158],[224,158],[0.5,0.71],"09f200542a0f02026431729a75da9968febec1eec38352bbee22a07dcfe5341d"],
  ["cracked-vinyl-seat","bvs05.frm","v",[25,39],[-1,1],[0,0,25,39],[0,0,77,121],[77,121],[0.5,0.854],"544874306d65fa185b06273b21efa37d86b1bc998b3cad9f14dc742634976056"],
  ["hoisting-hook","wire05.frm","u",[23,85],[-12,22],[0,0,23,56],[1,1,73,167],[74,168],[0.5,0.157],"b09ddd6a1146305ff8a08e242ab323f3839e8d2042ec23ed61775044648e156d"],
  ["torn-backed-stool","bvs07.frm","u",[25,43],[1,2],[0,0,25,43],[0,0,77,133],[77,133],[0.5,0.901],"e88d801605f729f6f4e73ff585a9b37a6a49b87171534032b6a261a38f075125"],
  ["bin","trashcn.frm","fixed",[25,35],[1,5],[0,0,25,35],[0,0,71,110],[71,110],[0.5,0.88],"a3d536dc56cad8db24427f02b5345cc985678f6627b747e3e5febaa2ef3d3c8a"],
  ["water-sign","sign12.frm","u",[107,81],[2,7],[0,0,107,81],[0,0,326,241],[326,241],[0.44,0.93],"d30dc40b62503c17f7d039aca0629fef1d0422961a8e479a254747988542f7f5"],
  ["diner","ss112.frm","u",[32,51],[2,5],[0,0,32,51],[0,0,86,152],[86,153],[0.5,0.86],"51862cdbde0f8f4669250decc0d2d35444b6b8151ebd245b47765e5716971b49"],
  ["electric-switch-bank","geckm05.frm","u",[159,143],[-48,31],[0,0,159,143],[0,0,473,427],[473,428],[0.5,0.783],"a908050ac7c1e1959365f32f3f86550a4f4549383a5a6ca036428a9255122685"],
  ["dial-panel","stcomp06.frm","v",[38,110],[8,6],[0,0,38,110],[1,2,116,328],[117,329],[0.5,0.86],"d9536371c78cf1eb5510ea7a4926d2f7f30bf3de9329a82c4ab9ccf0587756c9"],
  ["old-green","char05.frm","v",[42,47],[-3,12],[0,0,42,47],[0,0,130,148],[130,148],[0.5,0.83],"c47733161a4799e172ec7fb42d231d175cc3a0ae7f084c0e88381058c1a6438a"],
  ["forked-hitch","ca090.frm","front",[49,112],[2,7],[0,0,49,112],[0,1,146,337],[147,337],[0.5,0.96],"e49836e4f33e994d23e0fdad86159166473af5ba85ae36e27b7f48bc8588bd23"],
  ["boiler","minect13.frm","u",[65,56],[-14,4],[0,0,65,56],[0,0,198,167],[198,168],[0.5,0.8],"ba0fb338406149e6d086b3297e3c614f7cfbe38ec6b27751efa2b67ff812bbf7"],
  ["green-treatment-pump","gtank01.frm","u",[109,117],[-23,17],[0,0,109,117],[0,0,327,351],[327,351],[0.5,0.778],"84b3e97078c582362b5a8397c9c2f527f395f5125092ac9d7313e91215277fe0"],
  ["narrow-bed-and-pillow","aybed2.frm","v",[89,67],[16,25],[0,0,89,67],[0,0,267,203],[269,203],[0.5,0.701],"2e275e936ab0e0550d5b3cf0cb48c60b280876c39b798bb01de9d01c0368eca6"],
  ["hall-post","nec166.frm","corner",[57,134],[6,16],[0,0,57,134],[0,0,174,401],[174,401],[0.5,0.89],"6e14a7f3933aef76370fb0e997f73d2c69c3cf51fa49263d9e9dabefd5fc5263"],
  ["sealed-quarantine-chest","altar3.frm","v",[60,51],[13,25],[0,0,60,51],[0,0,177,159],[178,159],[0.5,0.68],"7da6e2bd609fbf08bc012d8bbead03707e64ae5b3e88d521797a40782e8e64d1"],
  ["hydrant","firehy.frm","fixed",[16,32],[0,3],[0,0,16,32],[0,0,51,99],[51,99],[0.5,0.9],"54e5fb6ffae59af0f53a3215b5033d49f64caf982377596fa7adf3c5f4b517db"],
  ["foot-tap","urinal3.frm","v",[17,43],[15,-17],[0,0,17,43],[0,0,54,131],[54,131],[0.5,0.91],"5ba9ef5e581bc3840660c5f75deb6f05091db4033dead458bd62dabcaa705246"],
  ["iron","newsp3.frm","v",[34,53],[1,7],[0,0,34,53],[0,0,99,161],[99,161],[0.5,0.89],"f5751f72580cc36e095b00a4d7e3dedc41eb20164ba9b1d8cfa0df3547d27cd3"],
  ["booth","v13comm.frm","u",[99,73],[-6,-30],[0,0,99,73],[0,0,297,222],[297,222],[0.5,0.72],"dbbfae41b0948605544b9732475beee356add74f2ef6975ad22c2134c8121284"],
  ["manager","chr6000.frm","u",[28,50],[0,5],[0,0,28,50],[0,0,86,155],[86,155],[0.5,0.85],"1e8c500c53eced35d4a3e3a43444b9ced083cb133b8dbd3563a6e3f29d373bf8"],
  ["union-valve","dead01.frm","u",[40,34],[-7,10],[0,0,40,34],[0,0,123,106],[123,106],[0.5,0.68],"50db92e347efbdf53f2393c55555e0a43994f43e09dbb5cc224db42e3aa14c16"],
  ["metered-parts-hopper","newsp5.frm","v",[44,52],[7,12],[0,0,44,52],[0,0,140,160],[140,160],[0.5,0.81],"705d8de0e70d62d91a791bb15be9f0c81012dccf02d02405f324a189b143d26f"],
  ["tin-marker","cross01.frm","v",[31,43],[1,5],[0,0,31,43],[0,0,102,161],[102,161],[0.5,0.86],"b739902bc3585d48c4f99dc86b3dc7790b4c1e581facaad0a15b8ea483abe229"],
  ["bare-fountain","urinal4.frm","v",[17,43],[15,-17],[0,0,17,43],[0,0,54,131],[54,131],[0.5,0.9],"ad1442cfd5d06b4d9db5513d7fb39c69846ffb0541e8506f3314985a66965e53"],
  ["plastic-trolley-chair","chair6.frm","u",[26,40],[4,4],[0,0,26,40],[0,0,79,121],[80,122],[0.5,0.83],"960548fe564154b981092d846cce317fff6f8f6ba30e9bce8c87adf2a878d368"],
  ["spherical-furnace","sstove2.frm","s",[67,87],[17,3],[0,0,67,87],[0,0,201,261],[201,261],[0.5,0.8],"2ef160b907224fb1e3e7544feb8aa4718641f67ff8f7173cc178e95c2d58c71c"],
  ["riveter-chair","ss107.frm","v",[24,47],[0,4],[0,0,24,47],[1,1,75,137],[76,138],[0.5,0.847],"123c040e51ff7663416725898d5b38fc26a2a8af354b1156e53ace2bb40565b1"],
  ["broken-ribbed-tank","mstr66.frm","u",[82,62],[-3,-43],[0,0,82,53],[0,0,251,161],[251,161],[0.5,0.73],"22d58cbf2cc279684f6a867d9604908b51c46bf2bdc827a14f486496f7f987b1"],
  ["overflow-sluice","watfall.frm","s",[49,101],[-27,73],[0,0,49,101],[0,0,184,374],[184,375],[0.5,0.79],"fbd3b2ba199b81353a809bf148ef33b61c06b497643d801de70d780132dba7d9"],
  ["call-station","comp4.frm","v",[39,107],[-21,15],[0,0,39,77],[0,0,122,233],[122,234],[0.5,0.72],"9d9867d9a83631500bb195cd7a04ee99b1c7b6d0a6c5168fbaca6bb2ab1ea7fe"],
  ["coolant-mixer","comp6.frm","v",[42,71],[5,-27],[0,0,42,71],[0,0,127,216],[127,216],[0.5,0.803],"a618c82de1cf578730e106f4946fe39010b1206144635acc6dafd8314d96ac35"],
  ["plank-barber-chair","bvs38.frm","u",[45,43],[2,5],[0,0,45,43],[0,0,134,134],[134,134],[0.5,0.787],"a0a282a54b19d4eef0850385dc4c182a279f5441c5bc35f1717febd696b3dfb3"],
  ["carved-shaft","cath13.frm","front",[33,118],[0,18],[0,0,33,118],[0,0,104,352],[104,353],[0.5,0.95],"ee9a0386fe3b340f995a1c7cb58465890b4bbb827e309ecc9d030a54b11ba470"],
  ["treadmill","extrdml1.frm","v",[74,74],[-2,32],[0,0,74,74],[0,1,218,222],[218,222],[0.5,0.71],"992797b0bf676a697a45e4242361d6a028702e9d4279a17adac494b9f6876b81"],
  ["colour-frequency-console","bvs47.frm","u",[61,72],[-16,3],[0,0,61,72],[0,0,186,218],[186,218],[0.5,0.78],"a7ff714f185ee2d09405fc3a72e1bef4aa08e6662f2c5bd505d2042e6a6d3496"],
  ["swivel-frame-only","bvs04.frm","v",[30,40],[-2,5],[0,0,30,40],[0,0,89,124],[89,124],[0.5,0.806],"7d95508e479b418b8f3323c8881031166a04b6266af4f27a01fefaf7a3afa618"],
  ["trash","scomp1.frm","front",[34,51],[2,5],[0,0,34,51],[0,0,96,155],[96,155],[0.5,0.9],"2a9dc108fd80cd9d7eb19302c2991e1a502f67d154e57afd7892acf2cac1a2ae"],
  ["fork","fork1.frm","u",[95,104],[-2,22],[0,0,95,104],[0,0,287,310],[288,310],[0.58,0.82],"02305521f7172adb35f690449e222b464b4c11c6eef843d6b96fcf00c0d6040c"],
  ["worn-waste-hopper","mstr57.frm","v",[60,68],[1,15],[0,0,60,68],[0,0,180,205],[180,205],[0.5,0.771],"95d267fd1acc8a790eebb46825b5c2226ffeecf951f8d5172d74fd2b769d88cf"],
  ["covered-casket","coffin07.frm","u",[73,49],[-3,11],[0,0,73,49],[0,0,274,185],[274,185],[0.5,0.826],"e3b672d84187eabe4b050869709814786034f4ca592c839cc10c848a99e19cbf"],
  ["office-correspondence-desk","tblmetl2.frm","u",[106,67],[-2,10],[0,0,106,67],[0,0,322,201],[322,201],[0.5,0.772],"92ee66f48e27d56b470106cf4794708e4549e141977c9118160371c8bbacd7b4"],
  ["riveter-chair-rear","ss106.frm","u",[33,45],[1,5],[0,0,33,45],[1,2,99,136],[100,137],[0.5,0.832],"a8341a6bc53587b1e4663610fbe9d529c688d91bc17f224670ec1c086dbcd80c"],
  ["worktop","tempsf05.frm","v",[57,55],[4,16],[0,0,57,55],[0,0,166,167],[166,168],[0.5,0.74],"3bfb4fa163f894f4ced71e9cc03f5efa85d63119ea19a5259de13c7168f36c8c"],
  ["canteen-chair-face","ss105.frm","v",[29,48],[1,6],[0,0,29,48],[0,1,85,148],[85,148],[0.5,0.834],"a2e4e1a629ea988d4d1316b04fedd127978d090a8c4cd6f21c2b34b4af500973"],
  ["clinic-chair","tblsad.frm","v",[108,95],[-24,19],[0,0,108,95],[1,1,309,280],[310,281],[0.5,0.69],"d92c625418e166443c9a2fe18ffaf8a79f7763bf60c04759aefa66f565ae2f1c"],
  ["padded-office-stool","chair7.frm","s",[19,36],[-1,1],[0,0,19,36],[0,0,63,111],[63,111],[0.5,0.836],"3c3cf13f139fbac550b854bd5fe126788d47eb0521de42d4ee3dfc9f28404137"],
  ["half-washstand","urinal2.frm","v",[18,43],[-5,-8],[0,0,18,43],[0,0,56,128],[57,128],[0.5,0.879],"66c70bffd00e8606a50d7ef379d3e538382ff96d768b1ea408b814100ed26a06"],
  ["upright-casket","coffin01.frm","u",[37,67],[-2,6],[0,0,37,67],[0,0,113,207],[113,207],[0.5,0.83],"7d1d9102240b83340affc5cb55ec73d10adbfb4018a49316fc6bfa729563b501"],
  ["shower-half-stall","bshowr1.frm","v",[67,103],[23,21],[0,0,67,103],[0,0,206,308],[206,309],[0.5,0.845],"bd47769e970c7823f928cf1e9e6e50f0e4b9e1cff6a36e2d98d21e963e4b6b28"],
  ["unlettered-yield-sign","yield1.frm","s",[29,82],[0,0],[0,0,29,82],[0,0,92,246],[92,246],[0.5,0.975],"85e4ba7c9970d9d21a9e4a4ca775dc68b782f2edceb9c470aa8cdc7f04e91b43"],
  ["lean-seat","bvs06.frm","u",[28,40],[3,1],[0,0,28,40],[0,0,81,125],[81,125],[0.5,0.83],"0ae01544dfd062f614df95999426fdef9e931d0562d7f9531711016ddd5ea9fc"],
  ["pump-foot","sink2.frm","u",[27,24],[-4,-13],[0,0,27,24],[0,0,89,76],[89,76],[0.4,0.66],"a4ef4c595d43aa4901c1288a3c3efca9c4ed6fa2773422801683a410a0ffa301"],
  ["exerciser","exstr1.frm","v",[48,63],[8,15],[0,0,48,63],[0,0,146,190],[147,190],[0.5,0.79],"ca82285c1d2ea9b06998215881273e6d9632571ed276c475e424b0650dae3baf"],
  ["old-back","char04.frm","u",[35,29],[0,11],[0,0,35,29],[0,1,103,91],[103,91],[0.5,0.81],"0acc867059a160a938317838ec4e5eff3accbf4aad8e14df700b5b88f9c61e1d"],
  ["thin-sweetcorn","corn3.frm","s",[25,88],[-2,2],[0,0,25,88],[1,1,84,263],[86,264],[0.5,0.922],"51ac9362c9cdb37ffe1ad92fa80c67dc720d2b8b85b22a7ebb527a607ab69bd1"],
  ["empty-satchel","backpack.frm","u",[18,22],[0,0],[0,0,18,22],[0,0,68,78],[69,78],[0.5,0.751],"ef29d810b33f408ca6b2e3230333f30e0a8ccec320f536eccb4fc20dbce234eb"],
  ["case","bcasefl.frm","fixed",[29,15],[0,0],[0,0,29,15],[1,0,102,55],[103,55],[0.5,0.68],"bd105757dd5ab6c29b5b23a67a1b47301f36fd62b349b7e6c9963585a6822c50"],
  ["callbox","slmach2.frm","u",[36,73],[7,5],[0,0,36,73],[0,0,99,221],[99,221],[0.5,0.87],"789cdf1b8cda09b9c17f84b3a16b6a7afe41951a6f90e724e93549260253db95"],
  ["ash-chair","ss110.frm","v",[33,49],[2,5],[0,0,33,49],[1,0,96,148],[96,148],[0.5,0.85],"be3afaf5cadc61c4198b696316a49916e8049cca446bea02e9afd63f61296070"],
  ["desk","desk1.frm","fixed",[84,59],[-21,17],[0,0,84,59],[0,0,296,203],[296,203],[0.5,0.78],"8e60c5e450a3ee8b615296a9749586529ca76434a561feb1ef21c82e61f8ac0d"],
  ["steel-locker-reverse","locker3.frm","v",[34,88],[1,7],[0,0,34,88],[0,2,121,311],[121,311],[0.5,0.89],"92bfaf9e4d5e0aeec5357d522859aa46e697b8aab0bec7c97d13613140bf0ed9"],
  ["speaking-tube","shipsc22.frm","s",[15,44],[0,3],[0,0,15,44],[1,1,62,166],[63,167],[0.5,0.91],"26ae52ae712884ba058dab6073b32a82e418257193e83a8c8b0f76089bbfd2bc"],
  ["tripod","camera01.frm","v",[38,73],[0,5],[0,0,38,73],[1,1,117,221],[118,222],[0.5,0.91],"f71419494f1bf8e52d925948add164e4f1722d50c46d056e7ca0b9c0d7bababa"],
  ["curio","bokcas1.frm","fixed",[60,76],[-9,12],[0,0,60,76],[0,0,206,264],[206,264],[0.5,0.84],"a56ab4c65e1d26284e0754943251dfd1b48318ca2f94afa4ae35cabd51abd0ad"],
  ["clerk-rolltop","desk2.frm","v",[68,63],[17,24],[0,0,68,63],[0,0,230,218],[230,218],[0.5,0.736],"b87a03180556f371e31d474442fd8244701b438e1ea2d964dc364e99cf1c4cd2"],
  ["age-worn-locker","locker5.frm","u",[34,87],[1,6],[0,0,34,87],[1,2,124,317],[124,318],[0.5,0.898],"8fea760cdf318257cdc982174c00322dbe0706909faa8fee11fd48989a24d356"],
  ["locker-with-steel-door","locker2.frm","u",[34,87],[1,6],[0,0,34,87],[0,0,120,311],[120,311],[0.5,0.887],"85e2b5c5e6f99291899563e9248e66d502b45cf3feed4c8d399509272abe5931"],
  ["green-supply-case","iceche.frm","u",[28,27],[0,0],[0,0,28,27],[0,0,102,102],[102,102],[0.5,0.745],"13a913d41e76db7a37bca0a374d78d07b59ea02ec801996ae37d3bc5b6a097c4"],
  ["drawers","sttable.frm","u",[69,62],[-25,17],[0,0,69,62],[2,2,228,206],[230,207],[0.5,0.8],"69bd62ad4fa3d49ee02096e0383f0a66eacc4543bb5aa5a8d8aa37632c27a806"],
]
// Opt-in standalone prints. Old lots also use the small installed tank
// and table. Never change those merely because a sheet was replaced.
const standalone=[
  ["oak-dining-table","ss101.frm","u",[95,69],[-5,15],[0,0,95,69],[0,0,286,202],[287,202],[0.5,0.674],"e2af72dcd4085e87a2f21debed50e8d1c95febb731a51ef8141c14c83eecda26"],
  ["cistern","watrtank.frm","u",[218,116],[97,34],[0,0,218,116],[1,1,653,349],[654,360],[0.4,0.74],"47ace131c2c0a52bb6890bcc79cf886a5d6ca91eebf1ea59cbd03ff51463c02d"]
]
const registry=new Map()
for(const [id,source,view,size,offset,ink,bounds,pixels,contact,hash] of frames.concat(fittedFrames,standalone)){
  // Retain the surveyed paint contact at the authored pin. Normalize
  // complete visible extents, including transparent *interior* pixels.
  // The original signed pin identifies the source hex, which can differ
  // from the wheel, leg or base selected by the location author.
  const [width,height]=pixels.map((n,i)=>2*n*(ink[i+2]-ink[i])/(bounds[i+2]-bounds[i]))
  registry.set(id,{source,view,size,offset,ink,bounds,pixels,contact,hash,width,height})
}
// These fits preserve aspect even for asymmetric paint margins. The
// address of a desk leg or plant root stays on the same world coordinate.
for(const [id,source,view,size,offset,pixels,contact,hash,unit,origin,ink] of contacts){
  if(registry.has(id))throw Error('Duplicate physical registration '+id)
  const extent=pixels.map(n=>n*unit)
  const pivot=contact.map((v,i)=>(ink[i]+(ink[i+2]-ink[i])*v-origin[i])/extent[i])
  registry.set(id,{source,view,size,offset,pixels,contact,hash,unit,origin,ink,
    pivot,width:2*extent[0],height:2*extent[1],catalogCover:true})
}
const optional=new Set(standalone.map(([key])=>key))
export function measured(p){
  const f=registry.get(p.id)
  if(!f||p.frameFit||p.survey)return p
  if(p.orientation!==f.view||p.rgbaSHA256!==f.hash||
     !f.pixels.every((v,i)=>p.pixels[i]===v&&p.pivot[i]===f.contact[i]))
    return {...p,fitIssue:'STALE_SILHOUETTE'}
  return optional.has(p.id)?{...p,standalone:f}:{...p,measured:f}
}

// These pieces entered the campaign with a collision profile inferred from
// the original brush. Keep that profile even as the visible ink changes.
for(const [id] of fittedFrames)registry.get(id).catalogCover=true

// This single-view catalog item also has a published, complete survey
// coating. Keep the existing ground contact while using the same edges.
const mailbox=registry.get('heater')
mailbox.contour={size:mailbox.size,ink:'survey/ink/ea3e777c1ee91103ebd55762.png',
  inkHash:'79aef8e854ff8a055635b33d038d9d46a1864963056881babadc1cf4b950d965',
  align:[-1/30,-1/41,32/30,44/41]}

// A size change in the inspector has a basis. Old, unmarked transforms
// describe an installed part in the document. New edits retain world units.
export function physicalFrame(p,o,reason,game,retain){
  const fit=!reason&&p.calibration
  const seat=(reason!=='STALE_SILHOUETTE'&&reason)||(p.layer==='walls'?'wall joint':p.layer==='roof'?'roof tile':
    p.flat?'floor run':o.onRoof?'roof mount':p.loop?'animated frame':
    !o.worldFrame&&!o.scaleFromFrame&&(o.offset?'installed offset':o.pivot?'custom pivot':
      o.scale!=null&&o.scale!==1?'legacy scale':null))
  const loose=!seat&&p.layer==='props'
  // Use the same signed FRM canvas as the surveyed coat. An explicit
  // pre-registration custom pivot still addresses its old paint bounds.
  const shared=!!(game&&loose&&fit&&!fit.original&&p.frameFit.inkHash&&
    !(o.pivot&&o.scaleFromFrame&&!o.worldFrame))
  const source=shared||!!(game&&loose&&p.measured?.contour)
  const frame=shared?{width:p.frameFit.native[0],height:p.frameFit.native[1],
    pivot:fit.pin.map((v,i)=>v/p.frameFit.native[i])}:fit||(loose&&game&&!retain&&(p.measured||o.designPrint&&p.standalone))
  const pixels=p.calibration?.original?p.frameFit.pixels:p.pixels
  return {loose,source,registration:reason||seat||retain||(fit?'registered frame':frame?'measured ink':'catalog contact'),
    width:frame?.width??p.width,height:frame?.height||p.height||p.width*pixels[1]/pixels[0],
    pivot:o.pivot||frame?.pivot||p.pivot}
}

// Compact installations with occupied neighbouring contacts. Keep the
// original seat until both halves can move together. Keys are map, piece
// and placement, so a newly placed example has no inherited exception.
const installed = new Map([
  ['plank-table', ['shared table setting', [
    'trail-survey/story-desk','trail-starter/story-board','brush/table','brush/bench',
    'upstairs/table','baseboard/guest']]],
  ['campbed', ['shared berth clearance', [
    'stacks/twelve-fold','rough-sleep/bed-0','rough-sleep/bed-1','rough-sleep/bed-2']]],
  ['halfshaft',['installed with jack or track',['under/axle','millroom/shaft']]],
  ['radio',['lantern clearance',['weather/main']]],
  ['shelf-u',['fitted between posts or bar stock',['chamber/casebook','tavern/bottle-rack']]],
  ['staff-car',['occupied roadside seat',['spur-radio/set-1']]],
  ['garden-tree',['shared garden bed',['heights/tree','beds/screen','hoof/bush']]],
  ['dry-plant',['fitted at pipe, stall or trail marker',[
    'scales-m/stall','trail-kin/trace','trail-survey/windrow-0','trail-survey/windrow-2',
    'trail-stake/windrow-0','trail-stake/windrow-2']]]
])
export function installation(p,o,map){
  if(!p.measured?.unit||o.worldFrame||o.scaleFromFrame)return
  const seat=installed.get(p.id)
  if(seat?.[1].includes(map?.id+'/'+o.id))return seat[0]
}
