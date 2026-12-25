// Collect short PCM frames without inference on the UI/audio thread.
class RingboundSpeechCapture extends AudioWorkletProcessor {
 constructor(){super();this.frame=new Float32Array(2048);this.used=0;this.running=true;this.port.onmessage=e=>{if(e.data==='flush'){this.running=false;this.send();this.port.postMessage({flushed:true});}};}
 send(){if(!this.used)return;const pcm=this.frame.slice(0,this.used);this.used=0;this.port.postMessage({pcm},[pcm.buffer]);}
 process(inputs){if(!this.running)return false;const input=inputs[0]?.[0];if(input)for(const value of input){this.frame[this.used++]=value;if(this.used===this.frame.length)this.send();}return true;}
}
registerProcessor('ringbound-speech-capture',RingboundSpeechCapture);
